import {
    authRequiredResponse,
    getCurrentUser,
    serverErrorResponse,
    pool,
    success,
    parsePagination,
    buildPageMeta,
    makeLogger,
} from "../../server/lib/index.js";

export async function GET(req) {
    const logger = makeLogger("score_log/GET");
    try {
        // 用户校验

        const user = await getCurrentUser();
        if (!user) return authRequiredResponse();

        const { page, limit, offset } = parsePagination(req, {
            defaultLimit: 5,
            maxLimit: 50,
        });

        const [result] = await pool.query(
            `SELECT id, delta, meta, created_at, reason
               FROM score_log
              WHERE user_id = ?
              ORDER BY created_at DESC, id DESC
              LIMIT ? OFFSET ?`,
            [user.id, limit, offset],
        );

        const [[{ total }]] = await pool.query(
            `SELECT COUNT(*) AS total FROM score_log WHERE user_id = ?`,
            [user.id],
        );

        return success(200, "查询成功", {
            result,
            ...buildPageMeta(total, { page, limit }),
        });
    } catch (err) {
        logger.error("GET : /api/score_log", err);
        return serverErrorResponse();
    }
}
