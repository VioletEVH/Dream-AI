import { SUBSCRIBE } from "../shared/index.js";

export const subscribeType = [
    { id: "first_grade", label: "直购" },
    { id: "month_grade", label: "月卡" },
    { id: "season_grade", label: "季卡" },
    { id: "year_grade", label: "年卡" },
];

export const purchase = {
    first_grade: {
        months: 0,
        kind: SUBSCRIBE.NULL,
        hint: "一次性到账，永久有效，不限使用时间",
        subscribes: [
            { money: 9.9, origin: 12, score: 100000 },
            { money: 19, origin: 24, score: 200000 },
            { money: 45, origin: 60, score: 500000 },
            { money: 99, origin: 120, score: 1200000 },
            { money: 199, origin: 240, score: 3000000 },
        ],
    },

    month_grade: {
        months: 1,
        kind: SUBSCRIBE.MONTH,
        hint: "开通当月一次性到账，到期后余额保留",
        subscribes: [
            { money: 29, origin: 39, score: 400000 },
            { money: 59, origin: 79, score: 900000 },
        ],
    },
    season_grade: {
        months: 3,
        kind: SUBSCRIBE.QUARTER,
        hint: "按季开通，积分开通时一次性到账",
        subscribes: [
            { money: 79, origin: 117, score: 1200000 },
            { money: 159, origin: 237, score: 2700000 },
        ],
    },
    year_grade: {
        months: 12,
        kind: SUBSCRIBE.YEAR,
        hint: "按年开通，单价最低",
        subscribes: [
            { money: 299, origin: 468, score: 5400000 },
            { money: 599, origin: 948, score: 12000000 },
        ],
    },
};

// 每元能买到多少积分
// 越高越划算
export const creditsPerYuan = (tier) => tier.score / tier.money;

export function buildTiers(planId) {
    const plan = purchase[planId];
    if (!plan) return { tiers: [], plan: null };

    const rates = plan.subscribes.map(creditsPerYuan);
    const best = Math.max(...rates);

    const tiers = plan.subscribes.map((tier, i) => ({
        ...tier,

        id: `${planId}_${tier.money}`,
        rate: rates[i],

        isBest: rates[i] === best && rates.indexOf(best) === i,

        off: tier.origin
            ? Math.round((1 - tier.money / tier.origin) * 100)
            : null,
    }));

    return { tiers, plan };
}

// 积分格式化
export function formatScore(n) {
    if (!Number.isFinite(n)) return "—";
    if (n >= 10000) {
        const w = n / 10000;

        return `${Number.isInteger(w) ? w : w.toFixed(1)} 万`;
    }
    return n.toLocaleString("zh-CN");
}

export function formatMoney(n) {
    if (!Number.isFinite(n)) return "—";
    return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, "");
}

// x/元
export function formatUnitRate(rate) {
    if (!Number.isFinite(rate)) return "—";
    return `${(rate / 10000).toFixed(2)} 万/元`;
}
