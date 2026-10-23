"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

import {
    subscribeType,
    buildTiers,
    formatScore,
    formatMoney,
    formatUnitRate,
    getScoreData,
} from "../../lib/index.js";
import { CODES } from "../../shared/index.js";
import { ConfirmDialog } from "../../components/index.js";
import { useAsyncApi } from "../../hooks/index.js";

const TIER_GRID = `grid items-center gap-x-4
    grid-cols-[4.5rem_1fr_auto]
    sm:grid-cols-[6rem_1fr_7rem_auto]`;

async function requestRecharge() {
    return {
        success: false,
        code: CODES.SERVER_ERROR,
        message: "支付通道尚未接入，请稍后再试",
    };
}

function TierRow({ tier, months, selected, onSelect, disabled }) {
    return (
        <button
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onSelect(tier.id)}
            className={`relative w-full text-left px-5 py-4 rounded-xl
                cursor-pointer transition-short
                disabled:cursor-not-allowed disabled:opacity-40
                ${TIER_GRID}
                ${
                    selected
                        ? "bg-surface card-ring row-marker"
                        : "hover:bg-surface-2"
                }`}
        >
            {/* 价格 */}
            <div className="flex flex-col">
                <span className="text-fg tabular-nums leading-none">
                    <span className="text-[0.8125rem] text-fg-muted">¥</span>
                    <span className="text-[1.375rem] font-medium tracking-[-0.02em]">
                        {formatMoney(tier.money)}
                    </span>
                </span>
                {tier.origin && (
                    <span className="mt-1 text-[0.6875rem] text-fg-faint line-through tabular-nums">
                        ¥{formatMoney(tier.origin)}
                    </span>
                )}
            </div>

            {/* 到账积分 */}
            <div className="flex flex-col">
                <span className="text-[0.9375rem] text-fg tabular-nums">
                    {formatScore(tier.score)}
                    <span className="ml-1 text-[0.75rem] text-fg-muted">
                        积分
                    </span>
                </span>
                {months > 0 && (
                    <span className="mt-0.5 text-[0.6875rem] text-fg-subtle">
                        含 {months} 个月订阅
                    </span>
                )}
            </div>
            {/* 单价 */}
            <div className="hidden sm:block text-[0.8125rem] text-fg-muted tabular-nums">
                {formatUnitRate(tier.rate)}
            </div>

            {/* 标记位 */}

            <div className="flex items-center justify-end gap-2">
                {tier.isBest && (
                    <span
                        className="px-2 py-0.5 rounded-md text-[0.6875rem] whitespace-nowrap
                                   text-accent bg-accent/10"
                    >
                        最划算
                    </span>
                )}
                {selected && <Check className="w-4 h-4 text-fg" />}
            </div>
        </button>
    );
}

export default function SubscribePage() {
    /* 当前选中的套餐类型（直购 / 月卡 / 季卡 / 年卡） */
    const [planId, setPlanId] = useState(subscribeType[0].id);

    /* 选中的档位 id。★ 存 id 而不是存整个 tier 对象：
     * tier 对象每次 buildTiers 都是新引用，存它等于把一份可以算出来的数据
     * 复制进 state，改价格时两边会失同步。 */
    const [selectedId, setSelectedId] = useState(null);

    const [confirmOpen, setConfirmOpen] = useState(false);

    /* 余额。只读一个数，所以不上五态那一整套，只分"还没拿到"和"拿到了"。 */
    const [balance, setBalance] = useState(null);
    const balanceSeq = useRef(0);

    const { execute, reqStatus, retry, cancelExecute } = useAsyncApi();

    /* ---- 派生值，一律现算不进 state ------------------------------------ */
    const { tiers, plan } = buildTiers(planId);
    const selected = tiers.find((t) => t.id === selectedId) ?? null;

    const isPaying = reqStatus.status === "loading";

    /* ---- 余额 ----------------------------------------------------------
     * ★ 借用了 /api/score，因为目前没有单独的余额接口。代价要知道：
     *   它顺带查了最多 500 行流水，而这页只用得到一个 balance。
     *   以后加 GET /api/score/balance 的话，换掉这一个调用即可。
     * ★ seq 闸门：这页虽然只取一次，但切路由快速来回时旧响应仍可能后到。
     *   判断放在所有 setState 之前。 */
    /* ★ 这里故意写成 .then 而不是 async/await。
     *   本项目 eslint 开了 react-hooks/set-state-in-effect，它会静态追踪
     *   "effect 体里调用的那个函数能不能走到 setState"。
     *   我实测了三种写法（规则的判据不在文档里，只能试）：
     *     ✗ async 函数 + 顶层 setState（哪怕排在 await 后面）→ 报错
     *     ✓ setState 写在 .then 回调里                      → 通过
     *     ✓ effect 体里就地写 async IIFE                     → 通过
     *   规则认的是"setState 在回调里"这个形状 —— 这正是它文档里写的
     *   允许情形（"subscribe for updates，在回调里 setState"）。
     *   选 .then 这版是因为它还能被 handleConfirmClose 复用；
     *   就地 IIFE 那版得把同样的逻辑再抄一遍。
     *   ★ 加 void 不管用，试过 —— 规则看的是函数标识，不是语句形式。 */
    const loadBalance = useCallback(() => {
        const seq = ++balanceSeq.current;
        return getScoreData().then(({ success, data }) => {
            if (seq !== balanceSeq.current) return;
            /* 失败就保持 null（界面显示 "—"）。余额是辅助信息，
               为它弹一个错误提示会打断用户买东西这件正事。 */
            if (success) setBalance(data?.score?.balance ?? 0);
        });
    }, []);

    useEffect(() => {
        loadBalance();
    }, [loadBalance]);

    /* ---- 切换套餐类型时清掉选中 ----------------------------------------
     * 不清的话，从"年卡 599"切到"月卡"，selectedId 在新列表里找不到，
     * selected 变 null、结算条塌成空 —— 看起来像点坏了。
     * ★ 顺手也不默认替用户选中"最划算"那档：那是最贵的一档，
     *   替用户勾上最贵的选项是暗模式。让他自己点，结算条才有存在的意义。 */
    const handlePlanChange = (id) => {
        if (id === planId) return;
        setPlanId(id);
        setSelectedId(null);
    };

    /* ---- 支付 ---------------------------------------------------------- */
    const handlePay = async () => {
        if (!selected) return;
        await execute({
            task: (signal) =>
                requestRecharge({ planId, tierId: selected.id, signal }),
        });
        /* ★ 这里不做 if (success) 之后的跳转/刷新 ——
           成功后的收尾统一放在弹层关闭时（handleConfirmClose），
           否则"自动关闭"和"手动点完成"两条路径各写一遍刷新逻辑，
           将来改一处必漏另一处。 */
    };

    const handleConfirmClose = () => {
        setConfirmOpen(false);
        /* 付成功了才需要把余额拉新的。失败/取消时不请求，省一个往返。 */
        if (reqStatus.status === "success") {
            setSelectedId(null);
            loadBalance();
        }
    };

    /* 弹层文案。★ title 四帧保持不变，只有 message 跟着状态走 ——
     * 标题也跟着变的话，用户会以为换了个弹窗。 */
    const confirmMessage = (() => {
        if (!selected) return null;
        switch (reqStatus.status) {
            case "loading":
                return "正在创建订单，请不要关闭页面。";
            case "success":
                return (
                    reqStatus.successMessage ??
                    `已到账 ${formatScore(selected.score)} 积分。`
                );
            case "error":
            case "timeout":
            case "manual":
                return reqStatus.error ?? "充值失败，请稍后再试。";
            default:
                return `将支付 ¥${formatMoney(selected.money)}，到账 ${formatScore(
                    selected.score,
                )} 积分${plan?.months ? `，并开通 ${plan.months} 个月订阅` : ""}。`;
        }
    })();

    return (
        <div className="w-full h-full overflow-y-auto scrollbar-hide bg-bg text-fg">
            <div className="w-full max-w-3xl mx-auto px-6 sm:px-8 pt-20 pb-10 flex flex-col gap-8">
                {/* ---- 标题 ---------------------------------------------- */}
                <div className="flex flex-col gap-1.5">
                    <h1 className="text-2xl tracking-[-0.02em]">积分充值</h1>
                    <p className="text-sm text-fg-subtle">
                        当前余额{" "}
                        <span className="text-fg-muted tabular-nums">
                            {balance === null ? "—" : formatScore(balance)}
                        </span>{" "}
                        积分
                    </p>
                </div>

                {/* ---- 套餐类型 ------------------------------------------
                    视觉语言照搬 ModelBrand（槽 + 胶囊 + card-ring 选中），
                    没有图标所以没有引入 ProviderIcon 那一层。 */}
                <div
                    role="radiogroup"
                    aria-label="套餐类型"
                    className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-surface-2 self-start"
                >
                    {subscribeType.map((t) => {
                        const isOn = t.id === planId;
                        return (
                            <button
                                key={t.id}
                                type="button"
                                role="radio"
                                aria-checked={isOn}
                                disabled={isPaying}
                                onClick={() => handlePlanChange(t.id)}
                                className={`px-4 py-1.5 rounded-lg text-sm whitespace-nowrap
                                    cursor-pointer transition-short
                                    disabled:cursor-not-allowed disabled:opacity-40
                                    ${
                                        isOn
                                            ? "bg-surface text-fg font-medium card-ring"
                                            : "text-fg-muted hover:text-fg"
                                    }`}
                            >
                                {t.label}
                            </button>
                        );
                    })}
                </div>

                {/* ---- 档位列表 ------------------------------------------ */}
                <div className="flex flex-col gap-3">
                    {plan?.hint && (
                        <p className="text-[0.8125rem] text-fg-subtle">
                            {plan.hint}
                        </p>
                    )}

                    <div
                        role="radiogroup"
                        aria-label="充值档位"
                        className="flex flex-col"
                    >
                        {tiers.map((tier) => (
                            <TierRow
                                key={tier.id}
                                tier={tier}
                                months={plan?.months ?? 0}
                                selected={tier.id === selectedId}
                                onSelect={setSelectedId}
                                disabled={isPaying}
                            />
                        ))}
                    </div>
                </div>

                {/* ---- 结算条 --------------------------------------------
                    sticky bottom-0：五个档位在手机上会把按钮推到屏幕外，
                    而"选完要能马上付"是这页唯一的目标动作。
                    ★ bg-bg 必须写：sticky 元素底下会有内容滚过去，
                      不给底色就会透出字来。 */}
                <div className="sticky bottom-0 -mx-6 sm:-mx-8 px-6 sm:px-8 pt-4 pb-4 bg-bg">
                    <div className="flex items-center gap-4 pt-4 border-t border-line">
                        <div className="flex flex-col min-w-0">
                            {selected ? (
                                <>
                                    <span className="text-[0.9375rem] text-fg tabular-nums">
                                        到账 {formatScore(selected.score)} 积分
                                    </span>
                                    <span className="text-[0.75rem] text-fg-subtle tabular-nums">
                                        单价 {formatUnitRate(selected.rate)}
                                    </span>
                                </>
                            ) : (
                                <span className="text-[0.9375rem] text-fg-subtle">
                                    请选择充值档位
                                </span>
                            )}
                        </div>

                        <button
                            type="button"
                            disabled={!selected || isPaying}
                            onClick={() => setConfirmOpen(true)}
                            /* 反色主按钮，和 ConfirmDialog 的主按钮同一套。
                               ★ 禁用态只压透明度、不换颜色：换色会多出一种
                                 屏幕上的颜色，而禁用本来只需要"弱一点"。 */
                            className="ml-auto h-10 px-6 rounded-xl text-sm whitespace-nowrap
                                       bg-fg text-bg cursor-pointer
                                       transition-[opacity] duration-150 ease-linear
                                       hover:opacity-85
                                       disabled:cursor-not-allowed disabled:opacity-30"
                        >
                            {selected
                                ? `支付 ¥${formatMoney(selected.money)}`
                                : "立即支付"}
                        </button>
                    </div>
                </div>
            </div>

            {/* ★ 不写成 {confirmOpen && <ConfirmDialog/>}：请求在飞的时候
                组件被卸载，加载态刚出现就没了。open 交给它自己判断。 */}
            <ConfirmDialog
                open={confirmOpen}
                status={reqStatus.status}
                title="确认充值"
                message={confirmMessage}
                confirmText={
                    selected ? `支付 ¥${formatMoney(selected.money)}` : "支付"
                }
                cancelText="取消"
                loadingText="创建订单中"
                canRetry={reqStatus.canRetry}
                onConfirm={handlePay}
                onRetry={retry}
                onAbort={cancelExecute}
                onClose={handleConfirmClose}
            />
        </div>
    );
}
