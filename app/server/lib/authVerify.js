
import crypto from "crypto";
import { cookies } from "next/headers";
import { fail, pool, success } from "./index.js";

export const getCurrentUser = async () => {
    // 获取cookie的raw
    const raw = (await cookies()).get("sid")?.value;
    if (!raw) return null;

    // 创建哈希进行token比对
    const token_hash = crypto.createHash("sha256").update(raw).digest("hex");
    const [row] = await pool.query(
        `SELECT u.id,u.name,u.nickname,u.email,u.avatar_url AS avatar FROM user_session us
        JOIN user u WHERE us.token_hash = ?
        AND u.id = us.user_id AND u.status = 0 AND us.revoked_at IS NULL AND us.expired_at > NOW() LIMIT 1`,
        [token_hash],
    );
    return row[0] ?? null;
};

// 登录检验
export const requireUser = async () => {
    const user = await getCurrentUser();
    console.log("用户session-record", user);
    if (!user) {
        return fail(401, "AUTH_REQUIRED", "用户未登录");
    }
    return success(200, "查询用户成功", user);
};
