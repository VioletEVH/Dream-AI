import {
    pool,
    verifyRequestBody,
    getCurrentUser,
    success,
    fail,
    serverErrorResponse,
    authRequiredResponse,
    dataRequiredResponse,
    normalizeUpstreamError,
    notFoundResponse,
    calculateCreditsMeta,
    resolveProviderEndpoint,
    bindAttachmentsToMessage,
    loadSessionAttachments,
    groupByMessageId,
    toPublicAttachment,
    buildUpstreamMessages,
    collectStorageKeysFromSeq,
    collectStorageKeysOfSession,
    detachAttachmentsFromSeq,
    removeFiles,
    runAgentLoop,
    makeLogger,
    createStream,
    safeParse,
    calculateTokens,
    promptTextForEstimate,
    CHARS_PER_TOKEN,
} from "../../server/lib/index.js";
import { insufficientResponse } from "../../server/lib/response.js";
import { AGENT_PERMITED } from "../../shared/enums.js";
import {
    resolveModel,
    SESSION_STATUS,
    CODES,
    ATTACHMENT_KIND,
    UPLOAD_LIMITS,
    supportsVision,
    AGENT_MODEL,
    AGENT_STATUS,
} from "../../shared/index.js";

export async function GET(req) {
    const logger = makeLogger("chat/GET");
    logger.info("检测到用户来访");
    try {
        // 用户校验
        const user = await getCurrentUser();
        if (!user) return success(200, "当前为游客模式", []);
        const wanted = new URL(req.url).searchParams.get("sessionId");

        let targetId = wanted;

        // 没指定就回退到最后访问的那个（首次进入页面的场景）
        if (!targetId) {
            const [latest] = await pool.query(
                `SELECT id FROM sessions_record
                 WHERE user_id = ?
                 ORDER BY updated_at DESC
                 LIMIT 1`,
                [user.id],
            );
            if (latest.length === 0) return success(200, "查询成功", []);
            targetId = latest[0].id;
        }

        // 查询全部对话
        const [rows] = await pool.query(
            `SELECT
                s.id,
                s.group_id   AS groupId,
                s.role,
                s.seq,
                s.content,
                s.model,
                s.status,
                s.created_at AS createdAt
            FROM session s
            JOIN sessions_record sr ON sr.id = s.session_id
            WHERE sr.user_id = ? AND sr.id = ?
            ORDER BY s.seq ASC`,
            [user.id, targetId],
        );

        const attachmentRows = await loadSessionAttachments(targetId, user.id);
        const grouped = groupByMessageId(attachmentRows);

        const data = rows.map((row) => ({
            ...row,
            attachments: (grouped.get(row.id) ?? []).map(toPublicAttachment),
        }));

        // 返回数据
        return success(200, "查询对话成功", data);
    } catch (err) {
        logger.error("[chat GET]", err);
        return serverErrorResponse();
    }
}
export async function POST(req) {
    // 日志
    const logger = makeLogger("chat/POST");
    try {
        // 用户身份校验
        const user = await getCurrentUser();
        if (!user) return authRequiredResponse();

        // 请求体校验
        const {
            success: isVerified,
            data,
            message,
        } = await verifyRequestBody(req);
        if (!isVerified) {
            logger.error(message);
            return serverErrorResponse();
        }

        // 变量区域
        let resumeStep;
        let context;
        let hasAttachments;
        const {
            sessionId,
            model,
            aiId,
            groupId,
            userId,
            userContent,
            // ★ 新增：这一轮要带的附件 id 列表（来自 /api/files 的返回）。
            //   默认空数组 —— 老的前端不传这个字段也能正常工作，
            //   这叫**向后兼容的扩展**：加字段不能让旧调用方挂掉。
            attachmentIds = [],
            isAgented,
            request_id,
            resume,
        } = data;

        // 只检查共同需要的幂等键
        if (!request_id) {
            return dataRequiredResponse();
        }

        // 分支
        if (Boolean(resume?.stepId)) {
            try {
                const [row] = await pool.query(
                    `UPDATE agent_step SET status = ? WHERE session_id = ? AND user_id = ? AND status = ? AND id = ?`,
                    [
                        AGENT_PERMITED[resume.decision]
                            ? AGENT_STATUS[0]
                            : AGENT_STATUS[4],
                        sessionId,
                        user.id,
                        AGENT_STATUS[2],
                        resume.stepId,
                    ],
                );
                if (row.affectedRows === 0) {
                    return fail(
                        409,
                        CODES.STEP_NOT_PENDING,
                        "该操作已处理或不存在",
                    );
                }
                const [result] = await pool.query(
                    `SELECT
                        s.model,
                        a.tool_name,
                        a.tool_call_id,
                        a.input,
                        a.context,
                        a.message_id,
                        a.status,
                        a.round
                    FROM agent_step a
                    JOIN session s ON s.id = a.message_id
                    WHERE a.id = ?`,
                    [resume?.stepId],
                );
                if (!result[0]) {
                    return notFoundResponse("该操作已失效，请重新提问");
                }
                resumeStep = {
                    stepId: resume.stepId,
                    decision: resume.decision,
                    ...result[0],
                };
                context = result[0].context;
            } catch (err) {
                logger.error("dbErr", err);
                return serverErrorResponse();
            }
        } else {
            hasAttachments =
                Array.isArray(attachmentIds) && attachmentIds.length > 0;

            if (
                !sessionId ||
                !model ||
                !aiId ||
                !groupId ||
                !userId ||
                (isAgented !== 0 && isAgented !== 1) ||
                (!userContent && !hasAttachments)
            )
                return dataRequiredResponse();

            // 数组形状和数量校验。
            // ★ 必须显式检查每一项是不是字符串：前端（或攻击者）传
            //   [{}, null, 123] 进来，下面的 IN (?) 会被 mysql2 展开成奇怪的 SQL。
            //   **凡是要进 SQL 的数组，先逐项验类型。**
            if (hasAttachments) {
                if (
                    attachmentIds.length > UPLOAD_LIMITS.MAX_FILES_PER_MESSAGE
                ) {
                    return fail(
                        400,
                        CODES.TOO_MANY_FILES,
                        `一条消息最多 ${UPLOAD_LIMITS.MAX_FILES_PER_MESSAGE} 个附件`,
                    );
                }
                if (attachmentIds.some((id) => typeof id !== "string" || !id)) {
                    return dataRequiredResponse();
                }
            }

            // 模型检验
            if (!resolveModel(model)) {
                const message = "所选模型不可用，请换一个模型";
                logger.error(message);
                // ★ 原来是裸的 INVALID_MODEL —— 一个没定义的标识符，
                //   直接 ReferenceError，被最外层 catch 吞成 500
                //   "服务器开小差了"，用户永远看不到"换个模型"这句提示。
                return fail(400, CODES.INVALID_MODEL, message);
            }
        }
        const isAgentRun = AGENT_MODEL[isAgented] || resume?.stepId;

        // 欠费检查
        const [check] = await pool.query(
            `SELECT balance FROM score WHERE user_id = ?`,
            [user.id],
        );
        const MODEL = resolveModel(model ?? resumeStep?.model);
        if (!MODEL) {
            return fail(
                400,
                CODES.INVALID_MODEL,
                "所选模型不可用，请换一个模型",
            );
        }
        // 欠费/模型是否付费检验
        if (
            Number(check[0].balance) <= 0 &&
            (MODEL.creditRate.input > 0 || MODEL.creditRate.output > 0)
        ) {
            return insufficientResponse();
        }

        // * ========== 附件预检 ==========
        /* ---------- 附件预检（在事务之前）----------
         *
         * ★ 为什么把检查放在事务外面：
         *   事务应该尽可能短 —— 它开着的时候会占着连接、持有行锁。
         *   所有"只读、且失败就整体放弃"的检查，都应该在 beginTransaction
         *   之前做完。进了事务就只做写。
         *
         * ★ 但这里有个竞态，必须想清楚：
         *   预检查到"这 3 个附件是你的、还是草稿"之后，到事务里真正 UPDATE
         *   之前，用户可能在另一个标签页把其中一个删了 / 用掉了。
         *   所以**预检不能代替写入时的条件**：
         *   bindAttachmentsToMessage 的 WHERE 里仍然带着
         *   user_id 和 message_id IS NULL，并且要比对 affectedRows。
         *
         *   这是并发编程里反复出现的一个模式，叫 TOCTOU
         *  （Time Of Check To Time Of Use，检查时刻与使用时刻之间的空隙）。
         *   记法很简单：**检查是为了给出好的错误信息，
         *   真正的保证必须写在那条会改数据的语句自己的条件里。**
         */
        let attachmentRowsForTurn = [];
        if (hasAttachments) {
            const [rows] = await pool.query(
                `SELECT id, kind, original_name FROM attachment
                 WHERE id IN (?) AND user_id = ? AND message_id IS NULL`,
                [attachmentIds, user.id],
            );
            attachmentRowsForTurn = rows;

            if (rows.length !== attachmentIds.length) {
                // 有 id 是假的 / 别人的 / 已经用过的。
                // 对外统一说"附件不存在或已失效"，不告诉他是哪一种 ——
                // 理由和 findAttachmentOwnedBy 里那段一样。
                logger.warn("附件预检不匹配", {
                    userId: user.id,
                    attachmentLength: attachmentIds.length,
                    rowsLength: rows.length,
                });
                return notFoundResponse("附件不存在或已失效，请重新上传");
            }

            /* 视觉能力检查 —— **这一轮带了图，但模型看不了图**。
             *
             * ★ 为什么这里要硬失败，而 buildUpstreamMessages 里对
             *   **历史**图片却是降级处理（替换成一句文字）：
             *
             *     当前这一轮：用户刚刚把图拖进来、正等着模型看它。
             *       静默降级 = 他花了积分、等了十秒，得到一个
             *       基于"没看见图"的回答，而且不知道为什么。
             *       这种失败必须**当场、明确**地告诉他。
             *
             *     历史轮次：用户可能是聊到一半自己换了模型。
             *       这时为了几轮之前的一张图直接拒绝服务，太粗暴了 ——
             *       他要问的是新问题。降级 + 留痕是更合适的。
             *
             *   同一件事在不同时机，该报错还是该降级，取决于
             *   **用户此刻的预期是什么**。这个判断没有通用答案，
             *   但"用户正在等它"是一个很好用的分界线。
             */
            const hasImage = rows.some((r) => r.kind === ATTACHMENT_KIND.IMAGE);
            if (hasImage && !supportsVision(model)) {
                return fail(
                    400,
                    CODES.VISION_UNSUPPORTED,
                    "当前模型不支持识图，请切换到带「可看图」标记的模型",
                );
            }
        }

        // 获取title
        const title =
            (userContent ?? "").trim().replace(/\s+/g, " ").slice(0, 30) ||
            attachmentRowsForTurn[0]?.original_name?.slice(0, 30) ||
            "新对话";

        // * 事务
        // * 创建新的对话记录
        // * 插入新轮次对话
        if (!resume || !resume?.stepId) {
            const conn = await pool.getConnection();
            try {
                // 开启事务
                await conn.beginTransaction();

                // * 越权
                // 会话记录表记录着会话id和用户id，如果盗取了会话id，只凭借自己的cookie里的id进行请求，会被阻止
                const [isNewTalk] = await conn.query(
                    `SELECT id,user_id FROM sessions_record WHERE id = ?`,
                    [sessionId],
                );
                // 对话存在，但用户id不匹配
                if (
                    isNewTalk.length !== 0 &&
                    user.id !== isNewTalk[0].user_id
                ) {
                    await conn.rollback();
                    return fail(404, CODES.NOT_FOUND, "对话记录不存在");
                }
                // * 创建新对话记录
                if (isNewTalk.length === 0) {
                    // 插入新的对话记录
                    await conn.query(
                        `INSERT INTO sessions_record (id,title,user_id) VALUES(?,?,?)`,
                        [sessionId, title, user.id],
                    );
                }
                // * 插入新轮次对话
                // 插入对话表
                const value = [
                    [
                        userId,
                        groupId,
                        "user",
                        model,
                        1,
                        userContent ?? "",
                        sessionId,
                        isAgented,
                    ],
                    [
                        aiId,
                        groupId,
                        "assistant",
                        model,
                        0,
                        "",
                        sessionId,
                        isAgented,
                    ],
                ];
                await conn.query(
                    `INSERT INTO session (id,group_id,role,model,status,content,session_id,isAgented) VALUES ?`,
                    [value],
                );

                /* ---- 把草稿附件绑到刚插入的那条 user 消息上 ----
                 *
                 * ★ 必须在**同一个事务**里，而且必须在 INSERT 之后：
                 *   attachment.message_id 有外键指向 session(id)，
                 *   消息行还没插进去的话，这条 UPDATE 会违反外键约束。
                 *
                 * ★ 为什么要比 affectedRows：见 attachmentService.js 的注释。
                 *   一句话：绑上 1 个和绑上 3 个，在"消息能不能发出去"这件事上
                 *   表现完全一样 —— 不比对的话这个 bug 永远不会浮出水面。
                 */
                if (hasAttachments) {
                    const bound = await bindAttachmentsToMessage(conn, {
                        ids: attachmentIds,
                        userId: user.id,
                        messageId: userId, // ← 这是那条 user 消息的 id（变量名是前端给的，有点误导）
                    });
                    if (bound !== attachmentIds.length) {
                        // 预检到现在之间被人动过（TOCTOU，见上面）。
                        // 整笔回滚：宁可让用户重发一次，也不要发出一条
                        // "附件少了一个但看起来很正常"的消息。
                        await conn.rollback();
                        logger.warn("附件绑定数量不符，已回滚", {
                            attachmentLength: attachmentIds.length,
                            bound: bound,
                        });
                        return notFoundResponse("附件已失效，请重新上传");
                    }
                }

                // 更新本次点击的对话记录的最新访问时间
                await conn.query(
                    `UPDATE sessions_record SET updated_at = NOW() WHERE id = ?`,
                    [sessionId],
                );
                await conn.commit();
            } catch (err) {
                await conn.rollback();
                throw err;
            } finally {
                await conn.release();
            }
        }

        /* ---------- 组装要发给厂商的 messages ----------
         *
         * ★ 这条 SQL 改了两处：
         *
         *   ① 多选了 s.id —— 组装时要靠它去 Map 里找这条消息的附件。
         *
         *   ② ORDER BY 从 s.created_at 改成 **s.seq**。
         *      这是个真 bug，而且你自己在 migrations/010 里就写过原因：
         *      user 和 assistant 两行是**同一条 INSERT** 插进去的，
         *      MySQL 的 CURRENT_TIMESTAMP 在同一条语句内是常量，
         *      所以这两行的 created_at **完全相同**。
         *      ORDER BY 遇到相同值时返回顺序是不确定的 ——
         *      也就是说，发给模型的历史里，AI 的回答可能排在提问**前面**，
         *      而且换个查询计划就会变。
         *      这种 bug 不会报错，只会让模型偶尔"答非所问"，
         *      你会以为是模型不行。
         *
         *      ★ 教训：**在一个地方发现的排序规则，要去所有排序的地方检查一遍。**
         *        你给 GET 用对了 seq，这条漏了 —— 它们是同一天写的。
         */
        const [historyRows] = await pool.query(
            `SELECT s.id, s.role, s.content
             FROM session s
             JOIN sessions_record sr ON sr.id = s.session_id
             WHERE sr.user_id = ? AND sr.id = ? AND s.status NOT IN (?) AND s.id <> ?
             ORDER BY s.seq ASC`,
            [user.id, sessionId, SESSION_STATUS.FAILED, aiId],
        );

        // 整个会话的附件一次查完，在内存里按消息分组（避免 N+1，见 attachmentService.js）
        const sessionAttachments = await loadSessionAttachments(
            sessionId,
            user.id,
        );

        const {
            messages: primaryMessages,
            imageCount,
            droppedImages,
        } = await buildUpstreamMessages({
            rows: historyRows,
            attachments: groupByMessageId(sessionAttachments),
            model,
        });

        const messages = context ?? primaryMessages;

        const promptText = promptTextForEstimate(messages);
        if (imageCount > 0 || droppedImages > 0) {
            logger.info(
                `本次请求带图 ${imageCount} 张，省略 ${droppedImages}张`,
            );
        }

        let full = "";
        let llmId;
        let upstream;
        let upstreamUsage;
        let round = 0;
        let agentMsg = messages;
        let settled = false;
        const saveOnce = async ({ id, status, content, credits, meta }) => {
            const conn = await pool.getConnection();
            try {
                await conn.beginTransaction();

                // 消息落库
                await conn.query(
                    `UPDATE session SET content = ?, status = ? WHERE id = ? AND session_id = ?`,
                    [content, status, id, sessionId],
                );
                //
                if (!credits) {
                    credits = MODEL.creditRate.score;
                    if (!credits) {
                        await conn.commit();
                        return true;
                    }
                }
                // 先改，UPDATE锁住行
                await conn.query(
                    `UPDATE score SET balance = balance - ? WHERE user_id = ?`,
                    [credits, user.id],
                );

                // 后查
                const [check] = await conn.query(
                    `SELECT balance FROM score WHERE user_id = ?`,
                    [user.id],
                );

                // 积分流水
                await conn.query(
                    `INSERT INTO score_log (user_id,delta,balance_after,reason,session_id,request_id,meta) VALUES(?,?,?,?,?,?,?)`,
                    [
                        user.id,
                        -credits,
                        Number(check[0].balance),
                        "对话消耗",
                        sessionId,
                        request_id,
                        JSON.stringify(meta),
                    ],
                );

                await conn.commit();
                return true;
            } catch (err) {
                // ★ 不能 throw：此刻流已经结束、内容已经显示给用户了，
                //   抛出去只会在服务端制造一个无人处理的异常。
                //   写库失败的后果是"刷新后这条回复没了"，要进日志，
                //   但不该让用户当场看到报错。
                logger.error("[chat] 写入回复失败", aiId, err);
                return false;
            } finally {
                await conn.release();
            }
        };
        const save = async ({ id, status, content }) => {
            const [result] = await pool.query(
                `SELECT
                    COALESCE(SUM(prompt_tokens),0)                   AS      realPrompt,
                    COALESCE(SUM(completion_tokens),0)               AS      realCompletion,
                    COALESCE(SUM(estimated_prompt_tokens),0)         AS      estPrompt,
                    COALESCE(SUM(estimated_completion_tokens),0)     AS      estCompletion,
                    MAX(estimated_completion_tokens)                AS      isEstimated
                FROM llm_call
                WHERE message_id = ? AND user_id = ? AND session_id = ? AND request_id = ?
                ORDER BY request_id DESC`,
                [aiId, user.id, sessionId, request_id],
            );

            const prompt =
                Number(result[0].realPrompt) + Number(result[0].estPrompt);
            const completion =
                Number(result[0].realCompletion) +
                Number(result[0].estCompletion);

            logger.info(`本次请求统计token数据:`, result[0]);
            const meta = calculateCreditsMeta({
                model: MODEL.upstreamName,
                promptTokens: prompt,
                completionTokens: completion,
                isEstimated: result[0].isEstimated,
            });
            await saveOnce({
                status: status,
                content: content,
                id: id,
                credits: meta.credits,
                meta: meta,
                isEstimated: result[0].isEstimated,
            });
        };

        // 保存数据库
        // 内部细节：
        //          先查llm_call表后落库score_log表
        //          积分表只在内部模型无倍率等业务错误时，才不选择存积分流水
        //          无需判断是否有full，否则会影响agent模式的统计
        //          agent模式一定导出新的assistantMsg
        // 时机：
        //       流过程：流结束DONE，流出现error错误事件
        //       会话中断：abort/关闭会话等
        const saveToDb = async (isSuccessed, errContent = "已中断生成") => {
            if (settled) return;
            settled = true;
            try {
                const hasContent = full !== "";
                // 输入tokens
                const prompt_tokens =
                    // 一次成功且完整的请求得到准确的prompt
                    upstreamUsage?.prompt_tokens ??
                    // 中断/流异常估算
                    Math.ceil(
                        promptTextForEstimate(agentMsg).length /
                            CHARS_PER_TOKEN,
                    );

                // 输出tokens
                const completion_tokens =
                    upstreamUsage?.completion_tokens ??
                    Math.ceil(full.length / CHARS_PER_TOKEN);

                // 先进性token埋点
                await calculateTokens({
                    conn: pool,
                    model: MODEL.upstreamName,
                    prompt: prompt_tokens,
                    completion: completion_tokens,
                    id: llmId,
                    userId: user.id,
                    sessionId: sessionId,
                    request_id: request_id,
                    round: round,
                    messageId: aiId,
                    isEstimated: upstreamUsage?.completion,
                });

                // 再根据埋点后的数据进行落库
                // 不保证本次请求会不会传useAge，有则用，无则不用
                await save({
                    status: isSuccessed
                        ? SESSION_STATUS.SUCCESS
                        : hasContent
                          ? SESSION_STATUS.ABORTED
                          : SESSION_STATUS.FAILED,
                    content: hasContent ? full : errContent,
                    id: aiId,
                });
            } catch (err) {
                logger.error("dbErr", err);
            }
        };

        // 中断监听
        req.signal.addEventListener("abort", () => {
            console.log("[chat] 客户端断开，已生成", full.length, "字", aiId);
            saveToDb(false, "已中断生成");
        });

        // 厂商派发
        const endpoint = resolveProviderEndpoint(MODEL.provider);
        if (!endpoint) {
            const message = "模型服务暂时不可用，请稍后重试";
            logger.error(`厂商未配置 endpoint/key: ${MODEL.provider}`);
            try {
                await pool.query(
                    `UPDATE session SET content = ?, status = ? WHERE id = ?`,
                    [message, SESSION_STATUS.FAILED, aiId],
                );
            } catch (dbErr) {
                logger.error("写入失败状态出错", { aiId: aiId, dbErr: dbErr });
            }
            return fail(502, CODES.UPSTREAM_ERROR, message);
        }

        // * 可查流协议
        // 创建自定义流
        const { stream, sendEvent, closeStream, errorStream, enqueueStream } =
            createStream();

        // 普通/agent模式处理
        // IIFE
        (async () => {
            try {
                // 判断是否开启
                if (isAgentRun) {
                    // 进行循环
                    const {
                        messages: looped,
                        toolsUsed,
                        awaiting,
                        round: runRound,
                    } = await runAgentLoop(
                        messages,
                        endpoint,
                        MODEL,
                        {
                            session_id: sessionId,
                            user_id: user.id,
                            message_id: aiId,
                            request_id: request_id,
                        },
                        resumeStep,
                        sendEvent,
                    );

                    // 结束收集数据
                    agentMsg = looped;
                    round = runRound + 1;
                    if (toolsUsed.length > 0) {
                        logger.info(
                            `agent 使用了工具: ${toolsUsed.join(", ")}`,
                        );
                    }
                    if (awaiting) {
                        closeStream();
                        return;
                    }
                }

                // 普通对话/agent最后一次总结
                upstream = await fetch(endpoint.url, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${endpoint.apiKey}`,
                    },
                    body: JSON.stringify({
                        model: MODEL.upstreamName,
                        messages: agentMsg,
                        stream: true,
                        temperature: 1.0,
                        stream_options: { include_usage: true },
                    }),
                });

                // http请求状态判断
                if (!upstream.ok) {
                    const detail = await upstream.text();
                    const e = normalizeUpstreamError(
                        resolveModel(model)?.provider,
                        upstream.status,
                        detail,
                    );

                    // 将来如果要统计 token，必须靠 status 过滤掉 status=2 的行。）
                    try {
                        await saveToDb(false, e.message);
                    } catch (dbErr) {
                        logger.error("写入失败状态出错", {
                            aiId: aiId,
                            dbErr: dbErr,
                        });
                        errorStream("error", serverErrorResponse());

                        // 退出
                        return;
                    }

                    // 迁移
                    // return fail(e.status, e.code, e.message);
                    // 错误入流
                    errorStream("error", e);

                    // 关流
                    closeStream();

                    // 退出
                    return;
                }

                // 泵送
                let buffer = "";

                // 阅读器
                const reader = upstream.body.getReader();

                // 解码器
                const decoder = new TextDecoder();

                while (true) {
                    // 读流
                    const { done, value } = await reader.read();

                    // 网层判断
                    // 目的：没有字符传来，TCP连接关闭，此时done = true
                    if (done) break;

                    // 泵入流
                    enqueueStream(value);

                    buffer += decoder.decode(value, { stream: true });
                    const lines = buffer.split("\n\n") ?? [];
                    buffer = lines.pop() ?? "";

                    for (let line of lines) {
                        const part = line.split("\n");
                        // 错误事件
                        const isError = part.some((p) =>
                            p.startsWith("error: "),
                        );

                        // 数据片段
                        const dataPart = part.find((p) =>
                            p.startsWith("data: "),
                        );
                        if (!dataPart) continue;

                        // 结束判断
                        const terminal = dataPart.slice(5).trim();
                        if (terminal === "[DONE]") {
                            await saveToDb(true);
                            closeStream();
                            return;
                        }

                        // 解析
                        const parsed = safeParse(terminal);
                        if (!parsed) {
                            logger.warn(
                                "遇到无法解析的JSON,已跳过,尝试解析为TEXT: ",
                            );
                            logger.info(terminal);
                            continue;
                        }

                        // 发现错误
                        if (isError) {
                            errorStream("error", parsed);

                            await saveToDb(false, parsed);

                            // 结束循环
                            return;
                        }

                        // 拼接
                        if (MODEL.provider === "Anthropic") {
                            const delta = parsed.content;
                            logger.info(delta);
                            if (delta) {
                                // 拼接
                                full += delta;
                            }
                        } else {
                            const delta = parsed.choices?.[0]?.delta?.content;
                            if (delta) {
                                // 拼接
                                full += delta;
                            }
                        }

                        // 最后一次流式才会获取usage;
                        upstreamUsage = parsed.usage;
                        if (upstreamUsage) {
                            const prompt_tokens = isAgentRun
                                ? Math.ceil(
                                      promptTextForEstimate(agentMsg).length /
                                          CHARS_PER_TOKEN,
                                  )
                                : upstreamUsage?.completion_tokens
                                  ? upstreamUsage?.prompt_tokens
                                  : Math.ceil(
                                        promptText.length / CHARS_PER_TOKEN,
                                    );

                            // 输出tokens
                            const completion_tokens =
                                isAgentRun && !upstreamUsage?.completion_tokens
                                    ? null
                                    : upstreamUsage?.completion_tokens
                                      ? upstreamUsage?.completion_tokens
                                      : Math.ceil(
                                            full.length / CHARS_PER_TOKEN,
                                        );
                            logger.info(
                                "普通对话/agent总结,厂商计算token",
                                upstreamUsage,
                            );
                            logger.info("普通对话/agent总结,我方估算", {
                                prompt_tokens: prompt_tokens,
                                completion_tokens: completion_tokens,
                                total_tokens: prompt_tokens + completion_tokens,
                            });
                        }
                    }
                }
            } catch (err) {
                logger.error("流式生成异常", err);

                await saveToDb(false, err.message);

                errorStream("error", {
                    code: CODES.STREAM_FAILED,
                    message: "生成中断，请重试",
                });
            }
        })();

        // 返回数据
        return new Response(stream, {
            headers: {
                "Content-Type": "text/event-stream; charset=utf-8",
                "Cache-Control": "no-cache, no-transform",
                "X-Accel-Buffering": "no",
                Connection: "keep-alive",
            },
        });
    } catch (err) {
        logger.error("未知错误", err);
        return serverErrorResponse();
    }
}
export async function DELETE(req) {
    const logger = makeLogger("chat/DELETE");
    try {
        // 用户身份校验
        const user = await getCurrentUser();
        if (!user) return authRequiredResponse();

        // 请求体校验
        const {
            success: isSuccessed,
            data,
            message,
        } = await verifyRequestBody(req);
        if (!isSuccessed) {
            logger.error("路由:[/api/chat:]", message);
            return serverErrorResponse();
        }
        // 数据解构及校验
        const { groupId, sessionId, retired, model } = data;
        if (!groupId || !sessionId) {
            logger.error("路由 [api/chat]: 缺少删除指定轮次对话的数据");
            return dataRequiredResponse();
        }
        logger.info(retired, model);
        // 重试标记
        if (retired) {
            // 重试验证模型
            const MODEL = resolveModel(model);
            if (!MODEL) {
                logger.error(
                    "DELETE: 路由 [api/chat]: 缺少重试需要校验的模型信息",
                );
                return dataRequiredResponse();
            }
            // 查余额
            const [balanceRow] = await pool.query(
                `SELECT balance FROM score WHERE user_id = ?`,
                [user.id],
            );
            const balance = balanceRow[0].balance ?? 0;

            // 余额不足以及不是免费模型
            if (
                balance <= 0 &&
                (MODEL.creditRate.input > 0 || MODEL.creditRate.output > 0)
            ) {
                return insufficientResponse();
            }
        }
        // 查询本轮对话的最小seq和本次删除的用户seq-MIN函数确定
        const [check] = await pool.query(
            `SELECT
                MIN(CASE WHEN s.group_id = ? THEN s.seq END) AS minGroupSeq,
                MIN(s.seq)                                   AS minSessionSeq
            FROM session s
            JOIN sessions_record sr ON s.session_id = sr.id
            WHERE sr.user_id = ? AND sr.id = ?`,
            [groupId, user.id, sessionId],
        );
        // 校验
        // 越权，重复删除，竟态删除
        if (check[0].minGroupSeq == null) {
            return notFoundResponse();
        }

        if (retired) {
            const conn = await pool.getConnection();
            let detached = [];
            let recordDeleted = false;
            try {
                await conn.beginTransaction();
                detached = await detachAttachmentsFromSeq(
                    sessionId,
                    user.id,
                    check[0].minGroupSeq,
                    conn,
                );

                if (check[0].minGroupSeq === check[0].minSessionSeq) {
                    await conn.query(
                        `DELETE FROM sessions_record WHERE id = ? AND user_id = ?`,
                        [sessionId, user.id],
                    );
                    recordDeleted = true;
                } else {
                    await conn.query(
                        `DELETE s FROM session s JOIN sessions_record sr ON s.session_id = sr.id WHERE sr.user_id = ? AND sr.id = ? AND s.seq >= ?`,
                        [user.id, sessionId, check[0].minGroupSeq],
                    );
                }

                await conn.commit();
            } catch (err) {
                await conn.rollback();
                throw err;
            } finally {
                conn.release();
            }

            return success(201, "删除成功", {
                ...(recordDeleted ? { recordDeleted: true } : {}),
                attachmentIds: detached,
            });
        }

        // ---- 路径 B：真的删除 ----
        // 删除对话记录
        if (check[0].minGroupSeq === check[0].minSessionSeq) {
            const keys = await collectStorageKeysOfSession(sessionId, user.id);
            await pool.query(
                `DELETE FROM sessions_record WHERE id = ? AND user_id = ?`,
                [sessionId, user.id],
            );
            await removeFiles(keys);
            return success(201, "删除成功", { recordDeleted: true });
        }

        const keys = await collectStorageKeysFromSeq(
            sessionId,
            user.id,
            check[0].minGroupSeq,
        );
        await pool.query(
            `DELETE s FROM session s JOIN sessions_record sr ON s.session_id = sr.id WHERE sr.user_id = ? AND sr.id = ? AND s.seq >= ?`,
            [user.id, sessionId, check[0].minGroupSeq],
        );
        await removeFiles(keys);
        return success(201, "删除成功");
    } catch (err) {
        logger.error("路由 [api/chat-delete]: ", err);
        return serverErrorResponse();
    }
}
