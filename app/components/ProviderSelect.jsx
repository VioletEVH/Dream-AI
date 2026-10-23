"use client";
import { ChevronDown } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useDismiss } from "../hooks/index.js";
import { ProviderIcon } from "./ProviderIcon.jsx";

export function ProviderSelect({
    providers,
    value, // 当前厂商 id（派生自 model.provider）
    onChange, // (providerId) => void —— 会连带切换模型
    currentModel, // 当前模型，用来显示"正在用"
    lastModelByProvider = {}, // { [providerId]: modelId } 每家上次用的
    className = "",
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);

    const triggerRef = useRef(null);
    const listRef = useRef(null);
    const optionRefs = useRef([]);
    const baseId = useId();

    const list = useMemo(() => {
        return (providers ?? [])
            .filter((p) => p.models?.length > 0)
            .map((p) => {
                const rememberedId = lastModelByProvider[p.id];
                const target =
                    p.models.find((m) => m.id === rememberedId) ?? p.models[0];
                return { ...p, target };
            });
    }, [providers, lastModelByProvider]);

    const currentIndex = list.findIndex((p) => p.id === value);
    const current = currentIndex >= 0 ? list[currentIndex] : null;

    const boxRef = useDismiss(isOpen, () => setIsOpen(false));

    const open = () => {
        setActiveIndex(currentIndex >= 0 ? currentIndex : 0);
        setIsOpen(true);
    };

    const close = (focusTarget) => {
        setIsOpen(false);
        if (focusTarget === "trigger") triggerRef.current?.focus();
    };

    const handlePick = (p) => {
        if (!p) return;
        onChange(p.id);
        close("trigger");
    };

    useEffect(() => {
        if (!isOpen) return;
        listRef.current?.focus();
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        optionRefs.current[activeIndex]?.scrollIntoView({ block: "nearest" });
    }, [isOpen, activeIndex]);

    const handleListKeyDown = (e) => {
        const last = list.length - 1;
        if (last < 0) return;

        switch (e.key) {
            case "ArrowDown":
                // 不拦的话方向键会滚动页面
                e.preventDefault();
                setActiveIndex((i) => (i >= last ? 0 : i + 1));
                break;
            case "ArrowUp":
                e.preventDefault();
                setActiveIndex((i) => (i <= 0 ? last : i - 1));
                break;
            case "Home":
                e.preventDefault();
                setActiveIndex(0);
                break;
            case "End":
                e.preventDefault();
                setActiveIndex(last);
                break;
            case "Enter":
            case " ":
                e.preventDefault();
                handlePick(list[activeIndex]);
                break;
            case "Escape":
                close("trigger");
                break;
            case "Tab":
                // 故意不 preventDefault：先还焦点再让浏览器照常走 Tab，
                // 拦下来用户就被困在浮层里出不去了。
                close("trigger");
                break;
            default:
                break;
        }
    };

    const handleTriggerKeyDown = (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            if (!isOpen) open();
        }
    };

    const listboxId = `${baseId}-listbox`;

    return (
        <div ref={boxRef} className={`relative ${className}`}>
            {/* ---------------- 触发按钮 ----------------*/}
            <button
                ref={triggerRef}
                type="button"
                onClick={() => (isOpen ? close("trigger") : open())}
                onKeyDown={handleTriggerKeyDown}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                aria-controls={listboxId}
                title={
                    current ? `厂商：${current.name}（点击切换）` : "选择厂商"
                }
                className={`flex items-center gap-2 h-8 px-2.5 rounded-lg
                            text-sm cursor-pointer transition-short
                            hover:bg-surface-3 hover:text-fg
                            ${isOpen ? "bg-surface-3 text-fg" : "text-fg-muted"}`}
            >
                {current && (
                    <ProviderIcon
                        providerId={current.id}
                        providerName={current.name}
                        size={16}
                    />
                )}

                <span className="max-w-20 sm:max-w-32 truncate">
                    {current ? current.name : "选择厂商"}
                </span>
                <ChevronDown
                    className={`w-3.5 h-3.5 shrink-0 text-fg-subtle transition-short
                                ${isOpen ? "rotate-180" : ""}`}
                />
            </button>

            {/* ---------------- 浮层 ----------------*/}
            <div
                ref={listRef}
                id={listboxId}
                role="listbox"
                tabIndex={-1}
                aria-label="选择模型厂商"
                aria-activedescendant={
                    isOpen && list[activeIndex]
                        ? `${baseId}-opt-${activeIndex}`
                        : undefined
                }
                onKeyDown={handleListKeyDown}
                /* w-64 → w-52：副行删掉之后最长的内容只是"Moonshot AI"，
                 * 宽度不跟着收的话右边会留一大片空白，面板看起来是空的。
                 * ★ 删内容要顺手收容器，否则减法只减掉了信息、没减掉体积。 */
                className={`absolute top-[calc(100%_+_0.375rem)] right-0 z-30
                            w-52 max-w-[calc(100vw_-_2rem)]
                            max-h-[min(22rem,60vh)] overflow-y-auto scrollbar-hide
                            rounded-xl float-panel p-1
                            outline-none transition-short
                            ${
                                isOpen
                                    ? "opacity-100 translate-y-0 pointer-events-auto"
                                    : "opacity-0 -translate-y-1 pointer-events-none"
                            }`}
            >
                {list.map((p, i) => {
                    const isCurrent = p.id === value;
                    const isActive = i === activeIndex;

                    const shownModel = isCurrent
                        ? (currentModel?.label ?? p.target?.label)
                        : p.target?.label;

                    return (
                        <button
                            key={p.id}
                            ref={(el) => {
                                optionRefs.current[i] = el;
                            }}
                            id={`${baseId}-opt-${i}`}
                            type="button"
                            role="option"
                            tabIndex={-1}
                            aria-selected={isCurrent}
                            onClick={() => handlePick(p)}
                            onMouseMove={() => setActiveIndex(i)}
                            /* 副行（"切换到 Claude Opus 4.7"）已删 —— 五行各背一行小灰字，
                             * 一屏就是十个文字对象，那是"油腻"的来源。
                             * ★ 信息没丢，挪进了 title：鼠标停下来才给，
                             *   而不是一直摊在眼前。**次要信息要能被问到，不必被看到。** */
                            title={
                                shownModel
                                    ? `${p.name} · ${isCurrent ? "正在用" : "切换到"} ${shownModel}`
                                    : p.name
                            }
                            className={`relative w-full flex items-center gap-2.5
                                        pl-3 pr-2.5 py-2 rounded-lg text-left
                                        cursor-pointer transition-short
                                        ${isActive ? "bg-surface-3" : "bg-transparent"}
                                        ${isCurrent ? "row-marker" : ""}`}
                        >
                            <ProviderIcon
                                providerId={p.id}
                                providerName={p.name}
                                size={16}
                            />

                            {/* 选中态只剩两重编码：左侧竖条（row-marker）+ 字色变实。
                             * 原来是竖条 + 加粗 + 对勾 + 字色，四个信号说同一件事；
                             * 对勾已删 —— 它和竖条完全重复，而且逼着每行右边留一块空位。
                             * ★ 形状（竖条）+ 明度（字色）已经够双重编码，
                             *   色觉障碍用户读得到竖条。 */}
                            <span
                                className={`min-w-0 flex-1 truncate text-sm
                                            ${isCurrent ? "text-fg" : "text-fg-muted"}`}
                            >
                                {p.name}
                            </span>
                        </button>
                    );
                })}

                {list.length === 0 && (
                    <p className="px-3 py-4 text-xs text-fg-subtle">
                        暂无可用厂商
                    </p>
                )}
            </div>
        </div>
    );
}
