import {
    getCurrentUser,
    authRequiredResponse,
    serverErrorResponse,
    fail,
    success,
    findAttachmentOwnedBy,
    deleteAttachmentOwnedBy,
    readFile,
    removeFile,
    makeLogger,
} from "../../../server/lib/index.js";
import { CODES, ATTACHMENT_KIND } from "../../../shared/index.js";

export async function GET(req, ctx) {
    const logger = makeLogger(`files/[id]/GET`);
    try {
        const user = await getCurrentUser();
        if (!user) return authRequiredResponse();

        const { id } = await ctx.params;

        const row = await findAttachmentOwnedBy(id, user.id);
        if (!row) return fail(404, CODES.NOT_FOUND, "附件不存在");
        let buffer;
        try {
            buffer = await readFile(row.storage_key);
        } catch (err) {
            logger.error(
                "[files GET] 数据库有记录但文件读取失败",
                id,
                row.storage_key,
                err?.code,
            );
            return fail(404, CODES.NOT_FOUND, "附件已失效");
        }

        const isImage = row.kind === ATTACHMENT_KIND.IMAGE;

        const headers = new Headers();
        headers.set("Content-Type", row.mime);

        headers.set("X-Content-Type-Options", "nosniff");

        const encoded = encodeURIComponent(row.original_name);
        headers.set(
            "Content-Disposition",
            `${isImage ? "inline" : "attachment"}; filename="file"; filename*=UTF-8''${encoded}`,
        );

        headers.set("Cache-Control", "private, max-age=31536000, immutable");
        headers.set("Content-Length", String(buffer.length));

        return new Response(buffer, { status: 200, headers });
    } catch (err) {
        logger.error("[files GET/:id]", err);
        return serverErrorResponse();
    }
}

export async function DELETE(req, ctx) {
    try {
        const user = await getCurrentUser();
        if (!user) return authRequiredResponse();

        const { id } = await ctx.params;

        const row = await findAttachmentOwnedBy(id, user.id);
        if (!row) return fail(404, CODES.NOT_FOUND, "附件不存在");

        if (row.message_id != null) {
            return fail(
                409,
                CODES.DUPLICATE,
                "该附件已随消息发送，请删除整条消息",
            );
        }

        const storageKey = await deleteAttachmentOwnedBy(id, user.id);
        if (storageKey) {
            try {
                await removeFile(storageKey);
            } catch (err) {
                logger.error(
                    "[files DELETE] 磁盘文件删除失败",
                    storageKey,
                    err,
                );
            }
        }

        return success(200, "已移除附件");
    } catch (err) {
        logger.error("[files DELETE/:id]", err);
        return serverErrorResponse();
    }
}
