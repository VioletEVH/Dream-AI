/**
 * ============================================================================
 * POST /api/files —— 上传聊天附件
 * ============================================================================
 *
 * 【为什么上传要单独一个接口，而不是和消息一起 multipart 发给 /api/chat】
 *
 * 合在一起看起来更"省事"，但会连锁出四个问题：
 *
 *   ① /api/chat 返回的是 SSE 流。要在同一个请求里先收几 MB 文件、
 *      再开始流式输出，意味着**用户点了发送之后要干等文件传完才看到第一个字**。
 *      现在的做法是选文件时就在后台传了，点发送时附件早就躺在服务器上。
 *   ② 失败混在一起。网络抖动导致上传失败时，用户的提问也一起没了，
 *      他得重新打字。分开之后，上传失败只需要重传那个文件。
 *   ③ 中断/重新生成会重复上传。点"停止"再"重新生成"，
 *      合并方案会把同样的文件再传一遍。
 *   ④ /api/chat 现在的请求体是 JSON，改成 multipart 要把
 *      verifyRequestBody 那一套全部重写。
 *
 * ★ 可以记成一条判断：**"大而慢的东西"和"要快速响应的东西"不要放进同一个请求。**
 *   这也是为什么业界几乎都是"先拿到一个 file id，再在业务请求里带这个 id"。
 *
 * 【代价：孤儿文件】
 * 用户选了文件、上传完了、然后关掉页面没发送 —— 这条记录永远停在
 * message_id IS NULL，磁盘上的文件也一直在。
 * 这是分离方案必然的代价，处理办法写在 migrations/012 的末尾。
 * 合并方案没有这个问题，但它有上面那四个问题，两害相权取其轻。
 * ============================================================================
 */

import {
    getCurrentUser,
    authRequiredResponse,
    serverErrorResponse,
    dataRequiredResponse,
    fail,
    success,
    buildStorageKey,
    saveFile,
    removeFiles,
    extractText,
    insertAttachment,
    deleteAttachmentsByIds,
    findAttachmentOwnedBy,
    toPublicAttachment,
} from "../../server/lib/index.js";
import {
    classifyFile,
    ATTACHMENT_KIND,
    UPLOAD_LIMITS,
    CODES,
    formatBytes,
} from "../../shared/index.js";

/**
 * 整个请求体的硬上限。
 * 5 个文件 × 5MB + multipart 自身的开销，留一点余量。
 *
 * ★ 为什么要在读 body 之前就按 content-length 拦一道：
 *   req.formData() 会把**整个请求体读进内存**再解析。
 *   不拦的话，有人 POST 一个 2GB 的请求就能把你的 Node 进程 OOM 掉 ——
 *   不需要任何漏洞，就是普通的 POST。这类攻击成本极低，必须在
 *   "开始读"之前就挡住。
 *
 *   ⚠️ 同时要知道 content-length 是**客户端说的**，可以撒谎
 *      （说 1KB 实际发 1GB）。所以它只是第一道便宜的闸门，
 *      真正的防线是反向代理（nginx 的 client_max_body_size）在
 *      传输层按实际字节数掐断。本地开发没有 nginx，
 *      所以这里先用它顶着，上线时记得在 nginx 上也配一条。
 */
const MAX_REQUEST_BYTES = 28 * 1024 * 1024;

export async function POST(req) {
    try {
        // ---------- 1. 身份 ----------
        const user = await getCurrentUser();
        if (!user) return authRequiredResponse();

        // ---------- 2. 体积闸门（在读 body 之前）----------
        const declared = Number(req.headers.get("content-length") ?? 0);
        if (declared > MAX_REQUEST_BYTES) {
            return fail(
                413, // 413 Payload Too Large —— 有专门的状态码就别用 400
                CODES.FILE_TOO_LARGE,
                `一次最多上传 ${formatBytes(MAX_REQUEST_BYTES)}`,
            );
        }

        // ---------- 3. 解析 multipart ----------
        let formData;
        try {
            formData = await req.formData();
        } catch (err) {
            // 不是合法的 multipart（或者传输中断）。
            // 这是客户端的问题，归 400，不要让它掉进最外层变成 500 ——
            // 500 会让你以为是自己的代码崩了，白白排查半天。
            console.warn("[files POST] multipart 解析失败", err?.message);
            return dataRequiredResponse();
        }

        // getAll 而不是 get：前端用同一个字段名 append 了多个文件。
        // ★ get() 只会拿到第一个，而且**不会报错** —— 传 3 个文件只存了 1 个，
        //   这种 bug 在测试时很难发现，因为你多半只会拖一个文件进去试。
        const files = formData.getAll("files").filter((f) => f && f.size >= 0);

        if (files.length === 0) return dataRequiredResponse();

        if (files.length > UPLOAD_LIMITS.MAX_FILES_PER_MESSAGE) {
            return fail(
                400,
                CODES.TOO_MANY_FILES,
                `一次最多上传 ${UPLOAD_LIMITS.MAX_FILES_PER_MESSAGE} 个文件`,
            );
        }

        // ---------- 4. 先全部校验，再全部落地 ----------
        /* ★ 这是本文件最该记住的结构：**两阶段**。
         *
         *   阶段一：只做检查和纯计算，不产生任何副作用（不写磁盘、不写库）
         *   阶段二：检查全过了，才开始写
         *
         *   为什么不边检查边写：用户传了 3 个文件，第 3 个不合格。
         *   边做边写的话，前 2 个已经躺在磁盘上了，而接口返回的是失败 ——
         *   用户以为什么都没发生，磁盘上却多了两个没人认领的文件。
         *
         *   "要么全部成功、要么什么都没发生"就是事务的思想。
         *   数据库给你现成的事务，**文件系统没有**，所以得自己用这个结构模拟。
         */
        const prepared = [];
        for (const file of files) {
            // 服务端重新跑一遍和前端完全相同的校验。
            // 前端那次是为了体验，这次才是安全 —— 见 shared/upload.js 顶部。
            const verdict = classifyFile(file);
            if (!verdict.ok) {
                return fail(400, verdict.code, `${file.name}：${verdict.message}`);
            }

            // File → Buffer。
            // arrayBuffer() 是 Web 标准，Buffer.from 把它包成 Node 的 Buffer。
            const buffer = Buffer.from(await file.arrayBuffer());

            // ★ 用**真实字节数**再卡一次。
            //   上面 classifyFile 看的是 file.size，那是解析器报的值。
            //   凡是"客户端或中间层给的数字"，在真正拿到实物之后都要复核一遍。
            //   这一步几乎不花钱，却能挡住"声明 1KB 实际 10MB"。
            const limit =
                verdict.kind === ATTACHMENT_KIND.IMAGE
                    ? UPLOAD_LIMITS.MAX_IMAGE_BYTES
                    : UPLOAD_LIMITS.MAX_TEXT_BYTES;
            if (buffer.length > limit) {
                return fail(
                    413,
                    CODES.FILE_TOO_LARGE,
                    `${file.name}：超过 ${formatBytes(limit)}`,
                );
            }

            // 文本类在这里就把正文抽出来（为什么是现在，见 extractText.js 顶部）
            let textContent = null;
            if (verdict.kind === ATTACHMENT_KIND.TEXT) {
                const extracted = extractText(buffer);
                if (extracted.error) {
                    return fail(
                        400,
                        CODES.INVALID_FILE,
                        `${file.name}：${extracted.error}`,
                    );
                }
                textContent = extracted.text;
            }

            prepared.push({
                buffer,
                kind: verdict.kind,
                // ★ mime 存我们**自己判定**的结果，不是原样存 file.type。
                //   file.type 可能是空字符串（.md 常见）或者离谱的值
                //   （.ts 被认成 video/mp2t）。下载时我们要用它做
                //   Content-Type，所以必须是一个我们认可的值。
                mime:
                    verdict.kind === ATTACHMENT_KIND.IMAGE
                        ? file.type
                        : "text/plain; charset=utf-8",
                // 文件名只做长度截断和去路径，不做别的加工 —— 它只用于显示。
                // basename 一下是因为某些浏览器在拖拽文件夹时会带上相对路径。
                originalName: safeName(file.name),
                sizeBytes: buffer.length,
                storageKey: buildStorageKey(user.id, verdict.ext),
                textContent,
            });
        }

        // ---------- 5. 落地：先磁盘，后数据库 ----------
        /* ★ 顺序是有讲究的：**先写磁盘，再写数据库。**
         *
         *   先写库的话，一旦磁盘写失败，库里就有一条指向不存在文件的记录 ——
         *   用户在界面上看得到这个附件、点下载是 500，而且这条脏数据
         *   会一直留着。
         *
         *   先写磁盘的话，最坏情况是"磁盘上多了个没人引用的文件"——
         *   没人看得见，清理脚本一扫就没了。
         *
         *   原则：**两个存储之间无法做事务时，让失败落在"可丢弃"的那一侧。**
         */
        const writtenKeys = [];
        const created = [];
        try {
            for (const item of prepared) {
                await saveFile(item.storageKey, item.buffer);
                writtenKeys.push(item.storageKey);

                const id = await insertAttachment({
                    userId: user.id,
                    kind: item.kind,
                    mime: item.mime,
                    originalName: item.originalName,
                    sizeBytes: item.sizeBytes,
                    storageKey: item.storageKey,
                    textContent: item.textContent,
                });
                created.push({
                    id,
                    kind: item.kind,
                    mime: item.mime,
                    name: item.originalName,
                    size: item.sizeBytes,
                    hasText: item.textContent != null && item.textContent !== "",
                });
            }
        } catch (err) {
            /* 中途失败：把这次产生的**两边**痕迹都清掉。
             *
             * ★ 这里原来只删了磁盘文件，没删已经 INSERT 成功的那几行，
             *   理由写的是"会被 message_id IS NULL 的清理逻辑带走"——
             *   但那个清理逻辑目前只是 migrations/012 末尾的一段 SQL 注释，
             *   **它不存在**。于是库里会留下指向已被删除文件的行。
             *
             *   ★ 教训：**不要把"以后会有的机制"当成现在的兜底。**
             *     注释里写"会被 XX 清理"的时候，先确认那个 XX 真的在跑。
             *     这里补上之后，失败路径不依赖任何未来的东西。
             *
             *   顺序仍然是先库后盘（删库可回滚、删盘不可），
             *   两边都用尽力而为的方式，不让清理本身再抛错。
             */
            console.error("[files POST] 落地失败，回滚本次写入", err);
            try {
                await deleteAttachmentsByIds(
                    created.map((c) => c.id),
                    user.id,
                );
            } catch (dbErr) {
                console.error("[files POST] 回滚数据库记录失败", dbErr);
            }
            await removeFiles(writtenKeys);
            return serverErrorResponse();
        }

        return success(201, "上传成功", created);
    } catch (err) {
        console.error("[files POST]", err);
        return serverErrorResponse();
    }
}

/**
 * GET /api/files?id=xxx —— 查单个附件的元信息（不含字节）。
 *
 * 这个接口目前前端用不到（上传时已经拿到元信息了），留着是因为
 * 刷新页面后要重建"待发送的附件"时会需要它。
 * ★ 写了但暂时没人调的接口，要在注释里说清楚它为什么存在，
 *   否则三个月后你会把它当成死代码删掉，然后在需要时重写一遍。
 */
export async function GET(req) {
    try {
        const user = await getCurrentUser();
        if (!user) return authRequiredResponse();

        const id = new URL(req.url).searchParams.get("id");
        const row = await findAttachmentOwnedBy(id, user.id);
        // 不存在和不属于你，对外是同一个回答。理由见 attachmentService.js
        if (!row) return fail(404, CODES.NOT_FOUND, "附件不存在");

        return success(200, "查询成功", toPublicAttachment(row));
    } catch (err) {
        console.error("[files GET]", err);
        return serverErrorResponse();
    }
}

/** 文件名清理：去掉路径部分，限制长度。只影响显示，不参与任何路径计算 */
function safeName(name = "") {
    const base = String(name).split(/[/\\]/).pop() || "未命名文件";
    // 255 是数据库列的长度；超了会被 MySQL 截断或报错，不如自己先截
    return base.slice(0, 200);
}
