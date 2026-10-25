import {
    authRequiredResponse,
    getCurrentUser,
    makeLogger,
    serverErrorResponse,
    pool,
    success,
    toPublicAttachment,
    groupByMessageId,
    loadSessionAttachments,
} from "../../server/lib/index.js";
import crypto from "crypto";
export async function GET(req) {
    const logger = makeLogger("initial/GET");
    logger.info("检测到用户来访");
    try {
        const user = await getCurrentUser();
        if (!user) {
            return authRequiredResponse();
        }

        const [recordRows] = await pool.query(
            `SELECT
                id,
                title,
                updated_at AS updatedAt
             FROM sessions_record
             WHERE user_id = ?
             ORDER BY updated_at DESC
             LIMIT 10`,
            [user.id],
        );

        if (recordRows.length === 0) {
            logger.info(recordRows);
            return success(201, "暂无聊天记录");
        }

        // Etag缓存对比
        let value = "";
        for (let record of recordRows) {
            value += record.id + record.updated_at;
        }
        const ETag = crypto.createHash("sha256").update(value).digest("hex");

        const ifNoneMatch = req.headers.get("if-none-match");

        if (ETag === ifNoneMatch) {
            return new Response(null, {
                status: 304,
                headers: {
                    "Cache-Control": "private, no-cache",
                    ETag: `${ETag}`,
                },
            });
        }

        const targetId = recordRows[0].id;

        const [sessionRows] = await pool.query(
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

        const data = sessionRows.map((row) => ({
            ...row,
            attachments: (grouped.get(row.id) ?? []).map(toPublicAttachment),
        }));

        // 返回数据
        return success(
            200,
            "查询对话成功",
            {
                sessionsRecord: recordRows,
                sessions: data,
            },
            {
                "Cache-Control": "private, no-cache",
                ETag: `${ETag}`,
            },
        );
    } catch (err) {
        logger.error("未知错误", err);
        return serverErrorResponse();
    }
}
