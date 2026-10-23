export function formatContext(n) {
    if (!n) return null;
    if (n >= 1_000_000) return `${parseFloat((n / 1_000_000).toFixed(1))}M`;
    if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
    return String(n);
}

export function formatRate(rate) {
    if (!rate) return "价格待定";
    if (rate.input === 0 && rate.output === 0) return "免费";
    if (rate.score) return `${rate.score} 积分`;
    return `${rate.input} / ${rate.output} 积分`;
}
export function splitRate(rate) {
    if (!rate) return { unknown: true };
    if (rate.input === 0 && rate.output === 0) return { free: true };
    return { input: rate.input, output: rate.output };
}
