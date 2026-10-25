import { cookies } from "next/headers";
import crypto from "crypto";
import { pool, success, fail, makeLogger } from "../../../server/lib/index.js";
export async function POST() {
    const logger = makeLogger("logout/POST");
    try {
        // cookie检查
        const raw = (await cookies())?.get("sid")?.value;
        if (raw) {
            const token = crypto.createHash("sha256").update(raw).digest("hex");
            await pool.query(
                `UPDATE user_session SET
                    revoked_at = NOW() WHERE token_hash = ?`,
                [token],
            );
        }

        // 重置cookie
        const cookieStore = await cookies();
        cookieStore.delete({ name: "sid", path: "/" });

        return success(200, "已注销账户", null, {
            "Cache-Control": "no-store",
        });
    } catch (err) {
        logger.error(err);
        return fail(500, "SERVER_ERROR", "服务器内部错误");
    }
}
