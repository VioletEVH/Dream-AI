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

            {/* ② 到账积分 */}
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

            <div className="hidden sm:block text-[0.8125rem] text-fg-muted tabular-nums">
                {formatUnitRate(tier.rate)}
            </div>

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
    const [planId, setPlanId] = useState(subscribeType[0].id);

    const [selectedId, setSelectedId] = useState(null);

    const [confirmOpen, setConfirmOpen] = useState(false);

    const [balance, setBalance] = useState(null);
    const balanceSeq = useRef(0);

    const { execute, reqStatus, retry, cancelExecute } = useAsyncApi();

    const { tiers, plan } = buildTiers(planId);
    const selected = tiers.find((t) => t.id === selectedId) ?? null;

    const isPaying = reqStatus.status === "loading";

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

    const handlePlanChange = (id) => {
        if (id === planId) return;
        setPlanId(id);
        setSelectedId(null);
    };

    const handlePay = async () => {
        if (!selected) return;
        await execute({
            task: (signal) =>
                requestRecharge({ planId, tierId: selected.id, signal }),
        });
    };

    const handleConfirmClose = () => {
        setConfirmOpen(false);

        if (reqStatus.status === "success") {
            setSelectedId(null);
            loadBalance();
        }
    };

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
                {/* 标题 */}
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

                {/* 套餐类型 */}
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

                {/* 档位列表 */}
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

                {/*  结算条 */}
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
