import { CODES } from "../../shared/index.js";
import { makeLogger } from "./index.js";
const logger = makeLogger("upstreamError");

const BAD_GATEWAY = 502;

const UNKNOWN = {
    code: CODES.UPSTREAM_ERROR,
    message: "模型服务暂时不可用，请稍后重试",
    status: BAD_GATEWAY,
};

function safeParse(raw) {
    if (!raw) return null;
    try {
        const parsed = JSON.parse(raw);
        return typeof parsed === "object" ? parsed : null;
    } catch {
        return null;
    }
}

const ZHIPU_CODES = {
    1211: {
        code: CODES.INVALID_MODEL,
        message: "所选模型不可用或模型不存在",
        status: 400, // 这个是"前端选错了"，不是上游的锅，所以不用 502
    },
    1214: {
        code: CODES.DATA_REQUIRED,
        message: "输入不能为空",
        status: 400,
    },
    1301: {
        code: CODES.UPSTREAM_ERROR,
        message: "内容未通过安全审核，请修改后重试",
        status: BAD_GATEWAY,
    },
    1302: {
        code: CODES.RATE_LIMITED,
        message: "请求太频繁了，请稍后再试",
        status: 429,
    },
    1305: {
        code: CODES.RATE_LIMITED,
        message: "该模型当前访问量过大，请您稍后再试",
        status: 429,
    },
};
const GPTGOD_CODES = {
    429: {
        code: CODES.INVALID_MODEL,
        message: "当前模型负载较高，请稍候重试，或者切换其他模型",
        status: 429,
    },
};

function normalizeZhipu(status, raw) {
    const body = safeParse(raw);
    const vendorCode = body?.error?.code;

    // 先按厂商业务码精确匹配（只有这里需要懂智谱的形状）
    if (vendorCode && ZHIPU_CODES[vendorCode]) {
        return ZHIPU_CODES[vendorCode];
    }

    // 认不出业务码，退回按 HTTP 状态码判断
    return byHttpStatus(status);
}

function byHttpStatus(status) {
    // 被限流
    if (status === 429) {
        return {
            code: CODES.RATE_LIMITED,
            message: "请求太频繁了，请稍后再试",
            status: 429,
        };
    }
    if (status === 401 || status === 403) {
        return {
            code: CODES.UPSTREAM_ERROR,
            message: "模型服务暂时不可用，请稍后重试",
            status: BAD_GATEWAY,
        };
    }

    return UNKNOWN;
}

const DEEPSEEK_CODES = {
    insufficient_balance: {
        code: CODES.UPSTREAM_ERROR,
        message: "模型服务暂时不可用，请稍后重试",
        status: BAD_GATEWAY,
    },

    invalid_request_error: {
        code: CODES.INVALID_MODEL,
        message: "请求参数有误，请换一个模型或换一种问法",
        status: 400,
    },
    rate_limit_reached: {
        code: CODES.RATE_LIMITED,
        message: "请求太频繁了，请稍后再试",
        status: 429,
    },
};

const MOONSHOT_CODES = {
    insufficient_balance: {
        code: CODES.UPSTREAM_ERROR,
        message: "模型服务暂时不可用，请稍后重试",
        status: BAD_GATEWAY,
    },
    resource_not_found_error: {
        code: CODES.NOT_FOUND,
        message: "请求模型不存在或已下架",
        status: 404,
    },
    invalid_request_error: {
        code: CODES.INVALID_MODEL,
        message: "请求参数有误，请换一个模型或换一种问法",
        status: 400,
    },
};

function normalizeDeepSeek(status, raw) {
    const body = safeParse(raw);
    const vendorCode = body?.error?.code;
    const vendorMsg = body?.error?.message ?? "";

    if (
        vendorCode === "invalid_request_error" &&
        vendorMsg.includes("Insufficient Balance")
    ) {
        return DEEPSEEK_CODES.insufficient_balance;
    }

    // 正常按 code 匹配
    if (vendorCode && DEEPSEEK_CODES[vendorCode]) {
        return DEEPSEEK_CODES[vendorCode];
    }

    return byHttpStatus(status);
}
function normalizeMoonShot(status, raw) {
    const body = safeParse(raw);
    const vendorCode = body?.error?.type;
    const vendorMsg = body?.error?.message ?? "";

    if (
        vendorCode === "invalid_request_error" &&
        vendorMsg.includes("Insufficient Balance")
    ) {
        return MOONSHOT_CODES.insufficient_balance;
    }

    // 正常按 code 匹配
    if (vendorCode && MOONSHOT_CODES[vendorCode]) {
        return MOONSHOT_CODES[vendorCode];
    }

    return byHttpStatus(status);
}

function normalizeGptGodCodex(status, raw) {
    const body = safeParse(raw);
    const vendorMsg = body?.error?.message;

    if (GPTGOD_CODES[status]) {
        return GPTGOD_CODES[status];
    }
    if (vendorMsg) {
        return {
            code: CODES.UPSTREAM_ERROR,
            message: vendorMsg,
            status: status,
        };
    }

    return byHttpStatus(status);
}
function normalizeGptGodAnthropic(status, raw) {
    const body = safeParse(raw);
    const vendorMsg = body?.error?.message;

    if (GPTGOD_CODES[status]) {
        return GPTGOD_CODES[status];
    }
    if (vendorMsg) {
        return {
            code: CODES.UPSTREAM_ERROR,
            message: vendorMsg,
            status: status,
        };
    }

    return byHttpStatus(status);
}

const ADAPTERS = {
    zhipu: normalizeZhipu,
    deepseek: normalizeDeepSeek,
    moonshot: normalizeMoonShot,
    gptgod_openai: normalizeGptGodCodex,
    gptgod_anthropic: normalizeGptGodAnthropic,
};

export function normalizeUpstreamError(provider, status, raw) {
    logger.error(
        "[upstream]",
        provider,
        status,
        String(raw ?? "").slice(0, 1000),
    );

    const adapter = ADAPTERS[provider];

    if (!adapter) {
        logger.error("[upstream] 没有对应的适配器", provider);
        return byHttpStatus(status);
    }

    try {
        return adapter(status, raw) ?? byHttpStatus(status);
    } catch (err) {
        logger.error("[upstream] 适配器异常", provider, err);
        return byHttpStatus(status);
    }
}

export function streamErrorEvent(code, message) {
    return `event: error\ndata: ${JSON.stringify({ code, message })}\n\n`;
}
