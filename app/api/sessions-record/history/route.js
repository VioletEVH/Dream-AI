import {
    pool,
    getCurrentUser,
    success,
    serverErrorResponse,
    parsePagination,
    buildPageMeta,
    escapeLike,
    pickSort,
    makeLogger,
} from "../../../server/lib/index.js";
const SORT_WHITELIST = {
    recent: "sr.updated_at DESC, sr.id ASC", // 最近用过的
    created: "sr.created_at DESC, sr.id ASC", // 最近创建的
    messages: "messageCount DESC, sr.id ASC", // 聊得最多的
    title: "sr.title ASC, sr.id ASC", // 按标题
};

export async function GET(req) {
    const logger = makeLogger("sessions-record/history/GET");
    try {
        const user = await getCurrentUser();
        if (!user) {
            return success(200, "当前为游客模式", {
                rows: [],
                ...buildPageMeta(0, { page: 1, limit: 12 }),
                sort: "recent",
                keyword: "",
            });
        }
        const { page, limit, offset } = parsePagination(req, {
            defaultLimit: 12,
            maxLimit: 48,
        });

        const params = new URL(req.url).searchParams;

        const keyword = (params.get("keyword") ?? "").trim().slice(0, 64);

        const sort = pickSort(params.get("sort"), SORT_WHITELIST, "recent");

        const where = ["sr.user_id = ?"];
        const args = [user.id];

        if (keyword) {
            where.push("sr.title LIKE ? ESCAPE '\\\\'");
            args.push(`%${escapeLike(keyword)}%`);
        }

        const whereSql = where.join(" AND ");

        const [rows] = await pool.query(
            `SELECT
                sr.id,
                sr.title,
                sr.created_at AS createdAt,
                sr.updated_at AS updatedAt,
                COUNT(s.id)   AS messageCount,
                (SELECT s2.model
                   FROM session s2
                  WHERE s2.session_id = sr.id
                  ORDER BY s2.seq DESC
                  LIMIT 1)   AS lastModel
             FROM sessions_record sr
             LEFT JOIN session s ON s.session_id = sr.id
             WHERE ${whereSql}
             GROUP BY sr.id
             ORDER BY ${sort.sql}
             LIMIT ? OFFSET ?`,
            [...args, limit, offset],
        );

        const [[{ total }]] = await pool.query(
            `SELECT COUNT(*) AS total FROM sessions_record sr WHERE ${whereSql}`,
            args,
        );

        return success(200, "查询成功", {
            rows: rows.map((r) => ({
                ...r,
                messageCount: Number(r.messageCount),
            })),
            ...buildPageMeta(total, { page, limit }),

            sort: sort.key,
            keyword,
        });
    } catch (err) {
        logger.error("[sessions-record/history GET]", err);
        return serverErrorResponse();
    }
}
