export const PROVIDERS = [
    {
        id: "gptgod_anthropic",
        name: "Anthropic",
        models: [
            {
                id: "claude-opus-5",
                upstreamName: "claude-opus-5",
                label: "Claude Opus 5",
                message: "强大的 Code 和逻辑推理能力。",
                contextWindow: 200000,
                creditRate: { input: 720, output: 3600 },
                vision: true,
            },
            {
                id: "claude-sonnet-4-6",
                upstreamName: "claude-sonnet-4-6",
                label: "Claude Sonnet 4.6",
                message: "能力和价格更均衡的一档。",
                contextWindow: 200000,
                creditRate: { input: 288, output: 1440 },
                vision: true,
            },
        ],
    },

    {
        id: "gptgod_openai",
        name: "OpenAI",
        models: [
            {
                id: "gpt-6-astra",
                upstreamName: "gpt-6-astra",
                label: "gpt 6 Astra",
                message: "",
                contextWindow: 272000,
                creditRate: { input: 130, output: 645 },
                vision: true,
            },
            {
                id: "gpt-6-sol",
                upstreamName: "gpt-6-sol",
                label: "gpt 6 sol",
                message: "",
                contextWindow: 272000,
                creditRate: { input: 40, output: 172 },
                vision: true,
            },
            {
                id: "gpt-5.6-sol",
                upstreamName: "gpt-5.6-sol",
                label: "gpt 5.6 sol",
                message: "",
                contextWindow: 272000,
                creditRate: { input: 100, output: 460 },
                vision: true,
            },
            {
                id: "gpt-5.6-terra",
                upstreamName: "gpt-5.6-terra",
                label: "gpt 5.6 terra",
                message: "",
                contextWindow: 272000,
                creditRate: { input: 40, output: 195 },
                vision: true,
            },
            {
                id: "gpt-5.5",
                upstreamName: "gpt-5.5",
                label: "gpt 5.5",
                creditRate: { score: 525 },
                vision: true,
            },
            {
                id: "gpt-5.6",
                upstreamName: "gpt-5.6",
                label: "gpt 5.6",
                creditRate: { score: 525 },
                vision: true,
            },
            {
                id: "gpt-image-2",
                upstreamName: "gpt-image-2-vip",
                label: "gpt image 2",
                creditRate: { score: 800 },
                vision: true,
            },
        ],
    },
    {
        id: "moonshot",
        name: "Moonshot AI",
        models: [
            {
                id: "kimi-k3",
                upstreamName: "kimi-k3",
                label: "Kimi k3",
                message:
                    "Kimi 迄今能力最强的模型，拥有 2.8 万亿参数，原生支持视觉理解，并拥有 100 万 token 上下文窗口，面向软件工程、知识工作和深度推理等前沿智能场景而设计。",
                contextWindow: 1048576,
                creditRate: { input: 400, output: 2000 },
                vision: true,
            },
            {
                id: "kimi-k2.7-code-highspeed",
                upstreamName: "kimi-k2.7-code-highspeed",
                label: "Kimi k2.7 code highspeed",
                message:
                    "Kimi K2.7 Code 的高速版模型，输出速度约 180 Tokens/s，短上下文场景可达 260 Token/s，带来更极致的编程体验。",
                contextWindow: 262144,
                creditRate: { input: 260, output: 1080 },
                vision: true,
            },
            {
                id: "kimi-k2.7-code",
                upstreamName: "kimi-k2.7-code",
                label: "Kimi k2.7 code",
                message:
                    "Kimi 的 Coding 模型，在长上下文中更可靠地遵循指令，能以更高的成功率完成编程任务，上下文 256k",
                contextWindow: 262144,
                creditRate: { input: 26, output: 540 },
                vision: true,
            },
            {
                id: "kimi-k2.6",
                upstreamName: "kimi-k2.6",
                label: "Kimi k2.6",
                message:
                    "支持视觉与文本输入、思考与非思考模式、对话与 Agent 任务，上下文 256k",
                contextWindow: 256000,
                creditRate: { input: 130, output: 540 },
                vision: true,
            },
        ],
    },
    {
        id: "zhipu",
        name: "智谱 AI",
        models: [
            {
                id: "glm-5.3-flash",
                upstreamName: "glm-5.3-flash",
                label: "GLM 5.3 Flash",
                message:
                    "原生多模态模型，部分能力对齐 Claude Opus 4.8，价格仅 1/40，让前沿智能真正普惠",
                contextWindow: 1000000,
                creditRate: { input: 16, output: 56 },
                vision: false,
            },
            {
                id: "glm-5.3",
                upstreamName: "glm-5.3",
                label: "GLM 5.3",
                message: "当前旗舰，1M 上下文，复杂推理和长文档能力最强。",
                contextWindow: 1000000,
                creditRate: { input: 160, output: 560 },
                vision: false,
            },
            {
                id: "glm-5-turbo",
                upstreamName: "glm-5-turbo",
                label: "GLM 5 Turbo",
                message: "面向 OpenClaw 龙虾场景深度优化",
                contextWindow: 200000,
                creditRate: { input: 520, output: 0 },
                vision: false,
            },
            {
                id: "glm-5",
                upstreamName: "glm-5",
                label: "GLM 5",
                message: "通用 Agent 助手的理想基座模型",
                contextWindow: 200000,
                creditRate: { input: 360, output: 0 },
                vision: false,
            },

            {
                id: "glm-4.7-flash",
                upstreamName: "glm-4.7-flash",
                label: "GLM 4.7 Flash",
                message: "智谱长期免费的轻量模型，日常对话和调试首选。",
                contextWindow: 200000,

                creditRate: { input: 0, output: 0 },
                vision: false,
            },
            {
                id: "glm-4.7",
                upstreamName: "glm-4.7",
                label: "GLM 4.7",
                message: "编程和 Agent 任务的主力模型，200K 上下文。",
                contextWindow: 200000,
                creditRate: { input: 40, output: 280 },
                vision: false,
            },
            {
                id: "glm-4.6v-flash",
                upstreamName: "glm-4.6v-flash",
                label: "GLM 4.6V Flash",
                message: "智谱的免费视觉模型，上传图片时选它。",
                contextWindow: 64000,
                creditRate: { input: 0, output: 0 },
                vision: true,
            },

            {
                id: "glm-4-flash",
                upstreamName: "glm-4-flash",
                label: "GLM 4 Flash",
                message: "官方版本2025.4.14的文本模型,限时免费",
                contextWindow: 128000,
                creditRate: { input: 0, output: 0 },
                vision: false,
            },
            {
                id: "glm-4-plus",
                upstreamName: "glm-4-plus",
                label: "GLM 4 Plus",
                message: "官方版本2025.4.14的文本模型,128k上下文",
                contextWindow: 128000,
                creditRate: { input: 100, output: 100 },
                vision: false,
            },
        ],
    },
    {
        id: "deepseek",
        name: "DeepSeek",
        models: [
            {
                id: "deepseek-flash",
                upstreamName: "deepseek-flash",
                label: "DeepSeek V4.1 Flash",
                message: "极低价格 + 1M 上下文，性价比路线。",
                contextWindow: 1000000,
                creditRate: { input: 21, output: 41 },
                vision: false,
            },
            {
                id: "deepseek-v4-pro",
                upstreamName: "deepseek-v4-pro",
                label: "DeepSeek V4 Pro",
                message: "DeepSeek 的高能力档，适合复杂推理。",
                contextWindow: 1000000,
                creditRate: { input: 63, output: 126 },
                vision: false,
            },
        ],
    },
];

/**
 *   MODEL_INDEX.get("glm-4.7").provider      // "zhipu"
 *   MODEL_INDEX.get("glm-4.7").upstreamName  // "glm-4.7"
 *   MODEL_INDEX.get("glm-4.7").creditRate    // { input: 40, output: 280 }
 *   MODEL_INDEX.get("不存在的")               // undefined ← 天然的白名单
 */
export const MODEL_INDEX = new Map(
    PROVIDERS.flatMap((p) =>
        p.models.map((m) => [
            m.id,
            { ...m, provider: p.id, providerName: p.name },
        ]),
    ),
);

export const resolveModel = (code) =>
    (typeof code === "string" && MODEL_INDEX.get(code)) || null;

export const supportsVision = (code) => resolveModel(code)?.vision === true;
