import {
    authRequiredResponse,
    serverErrorResponse,
    getCurrentUser,
    pool,
    success,
    makeLogger,
} from "../../server/lib/index.js";

const ALLOWED_TREND_DAYS = [3, 7, 10, 30];
const DEFAULT_TREND_DAYS = 7;

function resolveDays(raw) {
    const days = Number(raw);
    return ALLOWED_TREND_DAYS.includes(days) ? days : DEFAULT_TREND_DAYS;
}

export async function GET(req) {
    const logger = makeLogger("score/GET");
    try {
        const user = await getCurrentUser();
        if (!user) {
            return authRequiredResponse();
        }

        const days = resolveDays(new URL(req.url).searchParams.get("days"));

        const [score] = await pool.query(
            `SELECT balance, subscribe, subscribe_expired AS subscribeExpired
             FROM score WHERE user_id = ?`,
            [user.id],
        );
        const [scoreLog] = await pool.query(
            `SELECT id, delta, reason, meta, created_at
             FROM score_log
             WHERE user_id = ?
               AND session_id IS NOT NULL
               AND created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
             ORDER BY created_at DESC
             LIMIT 500`,
            [user.id, days],
        );

        return success(200, "查询成功", {
            score: score[0] ?? {
                balance: 0,
                subscribe: 0,
                subscribeExpired: null,
            },
            scoreLog,

            days,
        });
    } catch (err) {
        logger.error("GET /api/score: ", err);
        return serverErrorResponse();
    }
}
