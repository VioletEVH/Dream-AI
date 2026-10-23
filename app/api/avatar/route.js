import {
    authRequiredResponse,
    dataRequiredResponse,
    getCurrentUser,
    pool,
    serverErrorResponse,
    success,
    fail,
    makeLogger,
} from "../../server/lib/index.js";
import { ALLOWED_TYPES, MAX_SIZE, CODES } from "../../shared/index.js";
import { writeFile } from "fs/promises";

export async function POST(req) {
    const logger = makeLogger("avatar/POST");
    try {
        // 用户校验
        const user = await getCurrentUser();
        if (!user) {
            return authRequiredResponse();
        }

        // 解析前端头像文件
        const formData = await req.formData();
        const file = formData.get("avatar");
        if (!file) {
            return dataRequiredResponse();
        }

        // 文件校验
        const ext = ALLOWED_TYPES[file.type];
        const size = file.size;
        if (!ext || size > MAX_SIZE) {
            return fail(400, CODES.INVALID_FILE, "文件格式不支持");
        }

        // 写入磁盘
        let url;
        try {
            const fileName = `${crypto.randomUUID()}.${ext}`;
            url = `/upload/avatars/${fileName}`;
            const buffer = Buffer.from(await file.arrayBuffer());
            await writeFile(`./public${url}`, buffer);
        } catch (err) {
            logger.warn("路由 [api/avatar] 写入磁盘文件数据失败", err);
            return serverErrorResponse();
        }

        // 存入数据库
        await pool.query(`UPDATE user SET avatar_url = ? WHERE id = ?`, [
            url,
            user.id,
        ]);
        return success(200, "上传头像成功", { url });
    } catch (err) {
        logger.warn("POST: 路由 [api/avatar] 上传头像过程遇到问题", err);
        return serverErrorResponse();
    }
}
