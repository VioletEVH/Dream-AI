import { CODES, isRetryable } from "../shared/index.js";

export function createApiError({ code, message, status = 0, cause = null }) {
    // new Error() 是为了自动获得 stack（调试时能看到出错位置）
    const err = new Error(message);
    err.name = "ApiError";
    err.code = code ?? CODES.SERVER_ERROR;
    err.status = status;
    err.retryable = isRetryable(err.code);
    err.cause = cause;
    return err;
}

/** 判断是否是我们统一过的错误（代替 instanceof ApiError） */
export const isApiError = (err) => err?.name === "ApiError";

/** 兜底文案：只在后端没能给出 message 时使用（断网、崩溃、非 JSON 响应） */
const FALLBACK_TEXT = {
    [CODES.NETWORK_ERROR]: "网络连接失败，请检查网络后重试",
    [CODES.AUTH_REQUIRED]: "登录已失效，请重新登录",
    [CODES.NOT_FOUND]: "内容不存在或已被删除",
    [CODES.RATE_LIMITED]: "操作太频繁，请稍后再试",
    [CODES.UPSTREAM_ERROR]: "模型服务暂时不可用，请重试",
    [CODES.STREAM_ABORTED]: "已中断生成",
    [CODES.SERVER_ERROR]: "服务器开小差了，请稍后重试",
};

/** HTTP 状态码 → code。只在后端没给 code 时兜底（例如被网关/代理拦截） */
const STATUS_TO_CODE = {
    400: CODES.DATA_REQUIRED,
    401: CODES.AUTH_REQUIRED,
    403: CODES.AUTH_REQUIRED,
    404: CODES.NOT_FOUND,
    409: CODES.DUPLICATE,
    429: CODES.RATE_LIMITED,
    502: CODES.UPSTREAM_ERROR,
    503: CODES.UPSTREAM_ERROR,
    504: CODES.UPSTREAM_ERROR,
};

export async function toApiError(res) {
    let envelope = null;
    try {
        // 后端崩溃时可能返回 HTML，所以先取 text 再自己 parse，避免 res.json() 直接抛
        const text = await res.text();
        envelope = text ? JSON.parse(text) : null;
    } catch {
        envelope = null; // 不是 JSON，当作没有信封
    }
    const code =
        envelope?.code ?? STATUS_TO_CODE[res.status] ?? CODES.SERVER_ERROR;

    return createApiError({
        code,
        // ★ 优先用后端的 message，后端没给才用兜底
        message: envelope?.message || FALLBACK_TEXT[code] || "操作失败，请重试",
        status: res.status,
    });
}

/** 把 fetch 抛出的原生错误（断网 / 用户中断）转成 ApiError */
export function toNetworkError(err) {
    if (isApiError(err)) return err; // 已经是了，原样返回

    if (err?.name === "AbortError") {
        return createApiError({
            code: CODES.STREAM_ABORTED,
            message: FALLBACK_TEXT[CODES.STREAM_ABORTED],
            cause: err,
        });
    }
    if (err?.name === "TypeError") {
        return createApiError({
            code: CODES.SERVER_ERROR,
            message: FALLBACK_TEXT[CODES.SERVER_ERROR],
            cause: err,
        });
    }

    return createApiError({
        code: CODES.NETWORK_ERROR,
        message: FALLBACK_TEXT[CODES.NETWORK_ERROR],
        cause: err,
    });
}
