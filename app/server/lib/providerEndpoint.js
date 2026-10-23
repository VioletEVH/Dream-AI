const PROVIDER_ENDPOINTS = {
    zhipu: {
        url: "https://open.bigmodel.cn/api/paas/v4/chat/completions",
        apiKeyEnv: "ZHIPU_API_KEY",
    },
    deepseek: {
        url: "https://api.deepseek.com/chat/completions",
        apiKeyEnv: "DEEPSEEK_API_KEY",
    },
    moonshot: {
        url: "https://api.moonshot.cn/v1/chat/completions",
        apiKeyEnv: "MOONSHOT_API_KEY",
    },
    gptgod_openai: {
        url: "https://api.gptgod.online/v1/chat/completions",
        apiKeyEnv: "GPTGOD_API_KEY",
    },
    gptgod_anthropic: {
        url: "https://api.gptgod.online/v1/messages",
        apiKeyEnv: "GPTGOD_API_KEY",
    },
};

export function resolveProviderEndpoint(provider) {
    const entry = PROVIDER_ENDPOINTS[provider];
    if (!entry) return null;

    const apiKey = process.env[entry.apiKeyEnv];

    if (!apiKey) {
        console.error(
            `[providerEndpoint] ${provider} 缺少环境变量 ${entry.apiKeyEnv}`,
        );
        return null;
    }

    return { url: entry.url, apiKey };
}
