import { renderTextAttachment } from "./extractText.js";
import {
    ATTACHMENT_KIND,
    UPLOAD_LIMITS,
    ROLE,
    supportsVision,
} from "../../shared/index.js";
import { readFile } from "./fileStorage.js";

/**
 * @param {object}   args
 * @param {Array}    args.rows        session 表查出来的消息，按 seq 升序
 *                                    形如 { id, role, content }
 * @param {Map}      args.attachments message_id → 附件行数组（groupByMessageId 的产物）
 * @param {string}   args.model       模型 code，用来判断能不能发图
 * @returns {Promise<{messages: Array, imageCount: number, droppedImages: number}>}
 */
export async function buildUpstreamMessages({ rows, attachments, model }) {
    const canSeeImages = supportsVision(model);

    const allImageIds = [];
    if (canSeeImages) {
        for (const row of rows) {
            for (const att of attachments.get(row.id) ?? []) {
                if (att.kind === ATTACHMENT_KIND.IMAGE)
                    allImageIds.push(att.id);
            }
        }
    }

    const keptImageIds = new Set(
        allImageIds.slice(-UPLOAD_LIMITS.MAX_IMAGES_PER_REQUEST),
    );
    const droppedImages = allImageIds.length - keptImageIds.size;

    const messages = [];
    let imageCount = 0;

    for (const row of rows) {
        if (row.role === ROLE.ASSISTANT && !row.content) continue;
        const list = attachments.get(row.id) ?? [];

        if (row.role !== ROLE.USER || list.length === 0) {
            messages.push({ role: row.role, content: row.content ?? "" });
            continue;
        }

        const built = await buildUserContent({
            text: row.content ?? "",
            attachments: list,
            canSeeImages,
            keptImageIds,
        });
        imageCount += built.imageCount;
        messages.push({ role: ROLE.USER, content: built.content });
    }

    return { messages, imageCount, droppedImages };
}

async function buildUserContent({
    text,
    attachments,
    canSeeImages,
    keptImageIds,
}) {
    const textParts = [];
    const imageParts = [];
    let imageCount = 0;

    for (const att of attachments) {
        if (att.kind === ATTACHMENT_KIND.TEXT) {
            if (att.text_content) {
                textParts.push(
                    renderTextAttachment({
                        name: att.original_name,
                        text: att.text_content,

                        truncated:
                            att.text_content.length >=
                            UPLOAD_LIMITS.MAX_TEXT_CHARS,
                    }),
                );
            }
            continue;
        }

        // ---- 图片附件 ----
        if (att.kind === ATTACHMENT_KIND.IMAGE) {
            if (!canSeeImages) {
                textParts.push(
                    `[用户上传了图片：${att.original_name}，但当前模型不支持识图]`,
                );
                continue;
            }
            // 被上限挤掉的老图：同样留痕迹
            if (!keptImageIds.has(att.id)) {
                textParts.push(
                    `[历史图片：${att.original_name}（为控制长度已省略）]`,
                );
                continue;
            }

            try {
                const buffer = await readFile(att.storage_key);
                imageParts.push({
                    type: "image_url",
                    image_url: {
                        url: `data:${att.mime};base64,${buffer.toString("base64")}`,
                    },
                });
                imageCount += 1;
            } catch (err) {
                console.error(
                    "[buildUpstreamMessages] 图片读取失败，已跳过",
                    att.id,
                    att.storage_key,
                    err?.code,
                );
                textParts.push(`[图片 ${att.original_name} 读取失败]`);
            }
        }
    }

    const joinedText = [...textParts, text].filter(Boolean).join("\n\n");

    if (imageParts.length === 0) {
        return { content: joinedText, imageCount };
    }

    return {
        content: [
            ...imageParts,

            { type: "text", text: joinedText || "请看这张图片" },
        ],
        imageCount,
    };
}
