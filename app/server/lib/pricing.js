import { MODEL_INDEX } from "../../shared/index.js";

// 费率版本号

export const PRICING_VERSION = "2026-09-20";

// 美元 → 人民币的折算汇率
const USD_TO_CNY = 7.2;

// 1 token ≈ 1.5 个汉字
export const CHARS_PER_TOKEN = 1.5;

// 厂商真实成本，单位统一为 **元 / 百万 token**。
const MODEL_COST = {
    "glm-4.7-flash": {
        input: 0,
        output: 0,

        note: "官方免费模型，缓存也免费",
    },
    "glm-4.6v-flash": {
        input: 0,
        output: 0,

        note: "官方免费视觉模型",
    },
    "glm-4.7": {
        input: 2,
        output: 14,
        note: "分档计价，输入取最低档 2 元，输出取 >200 token 的 14 元档（保守估）",
    },
    "glm-5.3": {
        input: 8,
        output: 28,
        note: "1M 上下文旗舰，与 GLM-5.2 同价",
    },
    "glm-4-flash": {
        input: 0,
        output: 0,
        note: "官方版本2025.4.14的文本模型,限时免费",
    },
    "glm-4-plus": {
        input: 5,
        output: 5,
        note: "官方版本2025.4.14的文本模型, 128k上下文",
    },

    "deepseek-flash": {
        input: 0.14 * USD_TO_CNY, // $0.14/M（峰时、缓存未命中）→ 1.008 元/M
        output: 0.28 * USD_TO_CNY, // $0.28/M（峰时）→ 2.016 元/M
        note: "V4.1-Flash 峰时价；谷时减半。⚠️ 检索结果存在分歧，接入前需复核",
    },
    "deepseek-v4-pro": {
        input: 0.435 * USD_TO_CNY, // $0.435/M（峰时、缓存未命中）→ 3.132 元/M
        output: 0.87 * USD_TO_CNY, // $0.87/M（峰时）→ 6.264 元/M
        note: "V4-Pro 峰时价；谷时减半。⚠️ 检索结果存在分歧，接入前需复核",
    },
};

// 1 元人民币 = 多少积分

export const CREDITS_PER_CNY = 10000;

// 加价倍率
export const MARKUP = 2.0;

/**
 * @returns {{input: number, output: number} | null} 成本未知时返回 null
 */
export function deriveCreditRate(modelCode) {
    const cost = MODEL_COST[modelCode];
    if (!cost) return null;

    const toRate = (perMillionCNY) =>
        Math.ceil((perMillionCNY / 1000) * MARKUP * CREDITS_PER_CNY);

    return { input: toRate(cost.input), output: toRate(cost.output) };
}

/**
 * @param {object}  args
 * @param {string}  args.model            模型 code（不是 upstreamName）
 * @param {number}  args.promptTokens     上游 usage 里的输入 token 数
 * @param {number}  args.completionTokens 上游 usage 里的输出 token 数
 * @returns {number | null} 要扣的积分（非负整数）；费率未知时返回 null
 */
export function estimateCredits({ model, promptTokens, completionTokens }) {
    const rate = MODEL_INDEX.get(model)?.creditRate;
    if (!rate) return null;

    const pt = Number(promptTokens) || 0;
    const ct = Number(completionTokens) || 0;
    const raw = (pt / 1000) * rate.input + (ct / 1000) * rate.output;
    return Math.max(0, Math.ceil(raw));
}

export function describeCost({
    model,
    promptTokens,
    completionTokens,
    credits,
    estimated,
}) {
    return {
        model,
        prompt_tokens: Number(promptTokens) || 0,
        completion_tokens: Number(completionTokens) || 0,
        credits: credits ?? null,
        pricing_version: PRICING_VERSION,
        estimated,
    };
}
