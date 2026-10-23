import Claude from "@lobehub/icons/es/Claude/components/Mono";
import OpenAI from "@lobehub/icons/es/OpenAI/components/Mono";
import Moonshot from "@lobehub/icons/es/Moonshot/components/Mono";
import Zhipu from "@lobehub/icons/es/Zhipu/components/Color";
import DeepSeek from "@lobehub/icons/es/DeepSeek/components/Color";

const PROVIDER_ICONS = {
    gptgod_anthropic: { Icon: Claude, color: "#D97757" },
    gptgod_openai: { Icon: OpenAI },
    moonshot: { Icon: Moonshot },
    zhipu: { Icon: Zhipu },
    deepseek: { Icon: DeepSeek },
};

export function ProviderIcon({
    providerId,
    providerName = "",
    size = 16,
    className = "",
}) {
    const entry = PROVIDER_ICONS[providerId];

    if (entry) {
        const { Icon, color } = entry;
        return (
            <Icon
                size={size}
                style={color ? { color } : undefined}
                className={`shrink-0 ${className}`}
                aria-hidden="true"
            />
        );
    }

    const letter = (providerName ?? "").trim().charAt(0).toUpperCase();

    return (
        <svg
            viewBox="0 0 24 24"
            width={size}
            height={size}
            className={`shrink-0 ${className}`}
            fill="currentColor"
            aria-hidden="true"
        >
            {letter ? (
                <text
                    x="12"
                    y="12"
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="17"
                    fontWeight="700"
                >
                    {letter}
                </text>
            ) : (
                <circle
                    cx="12"
                    cy="12"
                    r="7.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    opacity="0.45"
                />
            )}
        </svg>
    );
}
