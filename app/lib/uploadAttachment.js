import { API, CODES } from "../shared/index.js";
import { createApiError, isApiError } from "./apiError.js";

export function uploadAttachment(file, { onProgress, signal } = {}) {
    return new Promise((resolve) => {
        const formData = new FormData();

        formData.append("files", file);

        const xhr = new XMLHttpRequest();
        xhr.open("POST", API.FILES);

        xhr.withCredentials = true;

        xhr.upload.onprogress = (e) => {
            if (!e.lengthComputable) return;
            onProgress?.(Math.round((e.loaded / e.total) * 100));
        };

        //   必须自己看 status。
        xhr.onload = () => {
            let envelope = null;
            try {
                envelope = JSON.parse(xhr.responseText);
            } catch {
                envelope = null; // 后端崩了返回 HTML 的情况
            }

            if (xhr.status >= 200 && xhr.status < 300) {
                // 后端返回的是数组（支持多文件），我们一次只传一个，取第 0 个
                const item = Array.isArray(envelope?.data)
                    ? envelope.data[0]
                    : null;
                if (!item) {
                    resolve(
                        toEnvelope(
                            createApiError({
                                code: CODES.SERVER_ERROR,
                                message: "上传返回数据异常",
                                status: xhr.status,
                            }),
                        ),
                    );
                    return;
                }
                resolve({ success: true, data: item });
                return;
            }

            resolve(
                toEnvelope(
                    createApiError({
                        code: envelope?.code ?? CODES.SERVER_ERROR,
                        message: envelope?.message || "上传失败，请重试",
                        status: xhr.status,
                    }),
                ),
            );
        };

        // ---- 传输层失败 ----
        xhr.onerror = () => {
            resolve(
                toEnvelope(
                    createApiError({
                        code: CODES.NETWORK_ERROR,
                        message: "网络连接失败，上传未完成",
                    }),
                ),
            );
        };

        // ---- 用户取消 ----
        // xhr.abort() 会触发 onabort（不会触发 onerror）
        xhr.onabort = () => {
            resolve(
                toEnvelope(
                    createApiError({
                        code: CODES.STREAM_ABORTED,
                        message: "已取消上传",
                    }),
                ),
            );
        };

        if (signal) {
            if (signal.aborted) {
                xhr.abort();
            } else {
                signal.addEventListener("abort", () => xhr.abort(), {
                    once: true,
                });
            }
        }

        xhr.send(formData);
    });
}

function toEnvelope(err) {
    if (isApiError(err)) {
        console.error("[upload]", err.code, err.message);
        return { success: false, code: err.code, message: err.message };
    }
    return { success: false, code: CODES.SERVER_ERROR, message: "上传失败" };
}

export async function removeAttachment(id) {
    try {
        const res = await fetch(API.FILE_ITEM(id), { method: "DELETE" });
        if (!res.ok) {
            console.warn("[upload] 删除草稿附件失败", id, res.status);
        }
    } catch (err) {
        console.warn("[upload] 删除草稿附件请求失败", id, err);
    }
}
