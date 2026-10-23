"use client";
import { ChevronsUpDown } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useDismiss } from "../hooks/index.js";
import { formatContext, formatRate } from "../lib/index.js";
import { ProviderIcon } from "./ProviderIcon.jsx";

export function ModelSelect({ providers, value, onChange, returnFocusRef }) {
    const [isOpen, setIsOpen] = useState(false);

    const [activeIndex, setActiveIndex] = useState(-1);

    const triggerRef = useRef(null);
    const listRef = useRef(null);
    const optionRefs = useRef([]);

    const baseId = useId();

    const groups = useMemo(
        () =>
            (providers ?? [])
                .filter((p) => p.models?.length > 0)
                .reduce((acc, p) => {
                    const prev = acc.at(-1);
                    const start = prev ? prev.start + prev.models.length : 0;
                    acc.push({
                        id: p.id,
                        name: p.name,
                        models: p.models,
                        start,
                    });
                    return acc;
                }, []),
        [providers],
    );

    const flat = useMemo(
        () =>
            groups.flatMap((g) =>
                g.models.map((m) => ({
                    ...m,
                    provider: g.id,
                    providerName: g.name,
                })),
            ),
        [groups],
    );

    const currentIndex = flat.findIndex((m) => m.id === value?.id);
    const current = currentIndex >= 0 ? flat[currentIndex] : null;

    // 点外部关闭。ref 要挂在**同时包住按钮和浮层**的容器上，见 useDismiss 顶部说明。
    const boxRef = useDismiss(isOpen, () => setIsOpen(false));

    const open = () => {
        setActiveIndex(currentIndex >= 0 ? currentIndex : 0);
        setIsOpen(true);
    };

    const close = (focusTarget) => {
        setIsOpen(false);
        if (focusTarget === "trigger") triggerRef.current?.focus();
        else if (focusTarget === "caller")
            (returnFocusRef?.current ?? triggerRef.current)?.focus();
    };

    const handleToggle = () => (isOpen ? close("trigger") : open());

    const handlePick = (m) => {
        if (!m) return;
        onChange(m);
        close("caller");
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
        const last = flat.length - 1;
        if (last < 0) return;

        switch (e.key) {
            case "ArrowDown":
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
                // 空格同样要拦，否则它也会滚一屏
                e.preventDefault();
                handlePick(flat[activeIndex]);
                break;
            case "Escape":
                close("trigger");
                break;
            case "Tab":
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
        <div ref={boxRef} className="relative">
            <button
                ref={triggerRef}
                type="button"
                onClick={handleToggle}
                onKeyDown={handleTriggerKeyDown}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                aria-controls={listboxId}
                title={
                    current
                        ? `${current.providerName} · ${current.label}`
                        : "选择模型"
                }
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg
                           text-sm text-fg-muted cursor-pointer transition-short
                           hover:bg-surface-3 hover:text-fg"
            >
                {current && (
                    <ProviderIcon
                        providerId={current.provider}
                        providerName={current.providerName}
                        size={16}
                    />
                )}

                <span className="max-w-56 truncate">
                    {current ? current.label : "选择模型"}
                </span>
                <ChevronsUpDown className="w-3.5 h-3.5 shrink-0" />
            </button>

            <div
                ref={listRef}
                id={listboxId}
                role="listbox"
                tabIndex={-1}
                aria-label="选择模型"
                aria-activedescendant={
                    isOpen && flat[activeIndex]
                        ? `${baseId}-opt-${activeIndex}`
                        : undefined
                }
                onKeyDown={handleListKeyDown}
                className={`absolute bottom-[calc(100%_+_0.5rem)] right-0 z-30
                            w-64 max-w-[calc(100vw_-_3rem)]
                            max-h-[min(22rem,55vh)] overflow-y-auto scrollbar-hide
                            rounded-xl float-panel p-1
                            outline-none origin-bottom transition-short
                            ${
                                isOpen
                                    ? "opacity-100 scale-y-100 pointer-events-auto"
                                    : "opacity-0 scale-y-0 pointer-events-none"
                            }`}
            >
                {groups.map((g) => (
                    <div
                        key={g.id}
                        role="group"
                        aria-labelledby={`${baseId}-grp-${g.id}`}
                    >
                        <div
                            id={`${baseId}-grp-${g.id}`}
                            className="sticky top-0 z-10
                                       flex items-center gap-1.5
                                       -mx-1 px-3 pt-2.5 pb-1 bg-surface
                                       text-[11px] text-fg-subtle select-none"
                        >
                            <ProviderIcon
                                providerId={g.id}
                                providerName={g.name}
                                size={13}
                            />
                            <span className="truncate">{g.name}</span>
                        </div>

                        {g.models.map((m, mi) => {
                            const i = g.start + mi;
                            const isCurrent = m.id === value?.id;
                            const isActive = i === activeIndex;
                            const ctx = formatContext(m.contextWindow);

                            return (
                                <button
                                    key={m.id}
                                    ref={(el) => {
                                        optionRefs.current[i] = el;
                                    }}
                                    id={`${baseId}-opt-${i}`}
                                    type="button"
                                    role="option"
                                    tabIndex={-1}
                                    aria-selected={isCurrent}
                                    onClick={() => handlePick(flat[i])}
                                    onMouseMove={() => setActiveIndex(i)}
                                    title={[
                                        ctx && `${ctx} 上下文`,
                                        formatRate(m.creditRate),
                                    ]
                                        .filter(Boolean)
                                        .join(" · ")}
                                    className={`relative w-full flex items-center
                                                px-3 py-2 rounded-lg text-left
                                                cursor-pointer transition-short
                                                ${isActive ? "bg-surface-3" : "bg-transparent"}
                                                ${isCurrent ? "row-marker" : ""}`}
                                >
                                    <span
                                        className={`min-w-0 flex-1 truncate text-sm
                                                    ${isCurrent ? "text-fg" : "text-fg-muted"}`}
                                    >
                                        {m.label}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                ))}

                {groups.length === 0 && (
                    <p className="px-3 py-4 text-xs text-fg-subtle">
                        暂无可用模型
                    </p>
                )}
            </div>
        </div>
    );
}
