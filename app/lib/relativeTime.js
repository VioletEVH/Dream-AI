const LEVELS = [
    { limit: 60, text: () => "刚刚" },
    { limit: 60 * 60, text: (s) => `${Math.floor(s / 60)} 分钟前` },
    { limit: 60 * 60 * 24, text: (s) => `${Math.floor(s / 3600)} 小时前` },
    { limit: 60 * 60 * 24 * 30, text: (s) => `${Math.floor(s / 86400)} 天前` },
];

export const relativeTime = (timeStamp) => {
    if (!timeStamp) return "";

    const then = new Date(timeStamp);

    if (Number.isNaN(then.getTime())) return "";

    const diff = (Date.now() - then.getTime()) / 1000;

    if (diff < 0) return "刚刚";

    for (const level of LEVELS) {
        if (diff < level.limit) return level.text(diff);
    }

    return then.toLocaleDateString("zh-CN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    });
};
