import { SUBSCRIBE_TEXT } from "../shared/index.js";
export const TREND_RANGES = [
    { days: 3, label: "近 3 天" },
    { days: 7, label: "近 7 天" },
    { days: 10, label: "近 10 天" },
    { days: 30, label: "近 30 天" },
];

export const DEFAULT_TREND_DAYS = 7;

/** 把时间戳转成 "10.1" 这种图表横轴标签。 */
export function toAxisDate(time) {
    const d = new Date(time);
    if (Number.isNaN(d.getTime())) return "";
    return `${d.getMonth() + 1}.${d.getDate()}`;
}

export function subscribeLabel(subscribe) {
    return SUBSCRIBE_TEXT[subscribe] ?? "无";
}

/** 今天的横轴标签，用来从分组结果里取"今日"。 */
function todayKey() {
    return toAxisDate(new Date().toISOString());
}

export function buildScoreStats(scoreLog) {
    const log = Array.isArray(scoreLog) ? scoreLog : [];

    const rows = log.map((d) => ({
        ...d,
        axis: toAxisDate(d.created_at),
        model: d.meta?.model ?? null,
        credits: Number(d.meta?.credits ?? 0),
        delta: Number(d.delta ?? 0),
    }));

    const models = [...new Set(rows.map((r) => r.model).filter(Boolean))];

    const byDay = new Map();
    for (const row of rows) {
        if (!row.axis) continue;
        if (!byDay.has(row.axis)) byDay.set(row.axis, []);
        byDay.get(row.axis).push(row);
    }

    const chart = [...byDay.entries()]
        .map(([axis, dayRows]) => {
            const base = Object.fromEntries(models.map((m) => [m, 0]));

            for (const row of dayRows) {
                if (row.model) base[row.model] += row.credits;
            }

            return { date: axis, ...base };
        })

        .sort((a, b) => {
            const ta = byDay.get(a.date)?.[0]?.created_at;
            const tb = byDay.get(b.date)?.[0]?.created_at;
            return new Date(ta).getTime() - new Date(tb).getTime();
        });

    const pieMap = new Map();
    for (const row of rows) {
        if (!row.model) continue;
        pieMap.set(row.model, (pieMap.get(row.model) ?? 0) + row.credits);
    }
    const pie = [...pieMap.entries()]
        .map(([model, consume]) => ({ model, consume }))
        .sort((a, b) => b.consume - a.consume);

    const today = byDay.get(todayKey()) ?? [];

    const todayConsume = today
        .filter((r) => r.delta < 0)
        .reduce((acc, r) => acc + Math.abs(r.delta), 0);

    const todayTalkCount = today.filter((r) => r.delta < 0).length;

    const usageMap = new Map();
    for (const row of rows) {
        if (!row.model) continue;
        usageMap.set(row.model, (usageMap.get(row.model) ?? 0) + 1);
    }
    const favoriteModel =
        [...usageMap.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

    return {
        chart,
        pie,
        models,
        todayConsume,
        todayTalkCount,
        favoriteModel,
        hasData: rows.length > 0,
    };
}

export function buildTodayPanel({
    balance,
    subscribe,
    todayConsume,
    todayTalkCount,
    favoriteModel,
    deviceCount,
    expiredAt,
}) {
    return [
        {
            key: "balance",
            label: "剩余积分",
            value: balance,

            tone: balance > 0 ? "positive" : "negative",
        },
        {
            key: "today-consume",
            label: "今日消耗",
            value: todayConsume,
            tone: todayConsume > 0 ? "negative" : "muted",
        },
        {
            key: "talk-count",
            label: "对话次数",
            value: todayTalkCount,
            tone: "accent",
        },
        {
            key: "favorite",
            label: "最近常用",
            value: favoriteModel,
            tone: "model",
        },
        {
            key: "subscribe",
            label: "当前订阅",
            value: subscribe,
            tone: subscribe === "无" ? "muted" : "info",
        },
        {
            key: "device",
            label: "在线设备",
            value: deviceCount,
            tone: "mint",
        },
        {
            key: "expired",
            label: "订阅到期",
            value: expiredAt,
            tone: "subtle",
        },
    ];
}
