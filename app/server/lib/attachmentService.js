import crypto from "node:crypto";
import { pool } from "./pool.js";
import { ATTACHMENT_KIND } from "../../shared/index.js";

export async function insertAttachment({
    userId,
    kind,
    mime,
    originalName,
    sizeBytes,
    storageKey,
    textContent = null,
    conn = pool,
}) {
    const id = crypto.randomUUID();
    await conn.query(
        `INSERT INTO attachment
            (id, user_id, kind, mime, original_name, size_bytes, storage_key, text_content)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            id,
            userId,
            kind,
            mime,
            originalName,
            sizeBytes,
            storageKey,
            textContent,
        ],
    );
    return id;
}

export async function findAttachmentOwnedBy(id, userId) {
    if (typeof id !== "string" || id === "") return null;
    const [rows] = await pool.query(
        `SELECT id, user_id, message_id, kind, mime, original_name,
                size_bytes, storage_key, text_content, created_at
         FROM attachment
         WHERE id = ? AND user_id = ?
         LIMIT 1`,
        [id, userId],
    );
    return rows[0] ?? null;
}

export async function bindAttachmentsToMessage(
    conn,
    { ids, userId, messageId },
) {

    if (!Array.isArray(ids) || ids.length === 0) return 0;

    const [res] = await conn.query(
        `UPDATE attachment
         SET message_id = ?
         WHERE id IN (?) AND user_id = ? AND message_id IS NULL`,
        [messageId, ids, userId],
    );
    // affectedRows = 匹配到并且真的改了的行数
    return res.affectedRows ?? 0;
}

export async function loadSessionAttachments(sessionId, userId) {
    const [rows] = await pool.query(
        `SELECT a.id, a.message_id, a.kind, a.mime, a.original_name,
                a.size_bytes, a.storage_key, a.text_content
         FROM attachment a
         JOIN session s ON s.id = a.message_id
         JOIN sessions_record sr ON sr.id = s.session_id
         WHERE sr.user_id = ? AND sr.id = ?
         ORDER BY s.seq ASC, a.created_at ASC`,
        [userId, sessionId],
    );
    return rows;
}

export function groupByMessageId(rows = []) {
    const map = new Map();
    for (const row of rows) {
        const list = map.get(row.message_id);
        if (list) list.push(row);
        else map.set(row.message_id, [row]);
    }
    return map;
}

export function toPublicAttachment(row) {
    return {
        id: row.id,
        kind: row.kind,
        mime: row.mime,
        name: row.original_name,
        size: Number(row.size_bytes),
        // 只给"有没有正文"这个布尔，不给正文本身。
        // 前端要显示"已读取 xx 字"的话，将来再加一个 textLength 列，
        // 也比把整篇文章发过去好。
        hasText: row.text_content != null && row.text_content !== "",
    };
}

export async function deleteAttachmentOwnedBy(id, userId) {
    const row = await findAttachmentOwnedBy(id, userId);
    if (!row) return null;

    await pool.query(`DELETE FROM attachment WHERE id = ? AND user_id = ?`, [
        id,
        userId,
    ]);
    return row.storage_key;
}

export async function collectStorageKeysFromSeq(sessionId, userId, seqFrom) {
    const [rows] = await pool.query(
        `SELECT a.storage_key
         FROM attachment a
         JOIN session s ON s.id = a.message_id
         JOIN sessions_record sr ON sr.id = s.session_id
         WHERE sr.user_id = ? AND sr.id = ? AND s.seq >= ?`,
        [userId, sessionId, seqFrom],
    );
    return rows.map((r) => r.storage_key);
}

/** 整个会话被删除时，查出它全部附件的 storage_key */
export async function collectStorageKeysOfSession(sessionId, userId) {
    const [rows] = await pool.query(
        `SELECT a.storage_key
         FROM attachment a
         JOIN session s ON s.id = a.message_id
         JOIN sessions_record sr ON sr.id = s.session_id
         WHERE sr.user_id = ? AND sr.id = ?`,
        [userId, sessionId],
    );
    return rows.map((r) => r.storage_key);
}

export async function detachAttachmentsFromSeq(
    sessionId,
    userId,
    seqFrom,
    conn = pool,
) {
    const [rows] = await conn.query(
        `SELECT a.id
         FROM attachment a
         JOIN session s ON s.id = a.message_id
         JOIN sessions_record sr ON sr.id = s.session_id
         WHERE sr.user_id = ? AND sr.id = ? AND s.seq >= ?`,
        [userId, sessionId, seqFrom],
    );
    const ids = rows.map((r) => r.id);
    if (ids.length === 0) return [];

    await conn.query(
        `UPDATE attachment SET message_id = NULL WHERE id IN (?) AND user_id = ?`,
        [ids, userId],
    );
    return ids;
}

export async function deleteAttachmentsByIds(ids, userId) {
    if (!Array.isArray(ids) || ids.length === 0) return 0;
    const [res] = await pool.query(
        `DELETE FROM attachment WHERE id IN (?) AND user_id = ?`,
        [ids, userId],
    );
    return res.affectedRows ?? 0;
}

export { ATTACHMENT_KIND };
