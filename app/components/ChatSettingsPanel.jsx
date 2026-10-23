"use client";
import {
    GlobeCheck,
    GlobeX,
    Sparkle,
    SlidersHorizontal,
    ThermometerSun,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useDismiss } from "../hooks/index.js";

import { AGENT_MODEL } from "../shared/index.js";
import { THINK_OPTIONS } from "../lib/index.js";

export function ChatSettingsPanel({
    permitNetWork,
    onNetWorkChange,
    thinkLevel,
    onThinkLevelChange,
    isAgented,
    onAgentChange,
    className = "",
}) {
    const [isOpen, setIsOpen] = useState(false);
    const triggerRef = useRef(null);
    const panelRef = useRef(null);

    const agentOn = AGENT_MODEL[isAgented] === true;

    const boxRef = useDismiss(isOpen, () => setIsOpen(false));

    useEffect(() => {
        if (!isOpen) return;
        panelRef.current?.focus();
    }, [isOpen]);

    const close = (focusTarget) => {
        setIsOpen(false);
        if (focusTarget === "trigger") triggerRef.current?.focus();
    };

    const handleKeyDown = (e) => {
        if (e.key === "Escape") {
            e.stopPropagation();
            close("trigger");
        }
    };

    const activeCount =
        (permitNetWork ? 0 : 1) +
        (thinkLevel !== 2 ? 1 : 0) +
        (agentOn ? 1 : 0);

    return (
        <div ref={boxRef} className={`relative ${className}`}>
            {/* ---------------- 触发按钮 ---------------- */}
            <button
                ref={triggerRef}
                type="button"
                onClick={() => (isOpen ? close("trigger") : setIsOpen(true))}
                aria-haspopup="dialog"
                aria-expanded={isOpen}
                title="对话参数（联网 / 推理强度 / Agent）"
                className={`relative group flex items-center px-2 py-1.5 rounded-lg
                            cursor-pointer transition-short
                            hover:bg-surface-3 hover:text-fg
                            ${isOpen || agentOn ? "bg-surface-3 text-fg" : "text-fg-subtle"}`}
            >
                <SlidersHorizontal
                    className={`w-5 h-5 transition-short
                                ${agentOn ? "text-accent" : ""}`}
                />
            </button>

            <div
                ref={panelRef}
                role="dialog"
                aria-label="对话参数"
                tabIndex={-1}
                onKeyDown={handleKeyDown}
                className={`absolute bottom-[calc(100%_+_0.375rem)] left-0 z-30
                            w-64 max-w-[calc(100vw_-_2rem)]
                            rounded-xl float-panel p-1 outline-none
                            transition-short
                            ${
                                isOpen
                                    ? "opacity-100 translate-y-0 pointer-events-auto"
                                    : "opacity-0 translate-y-1 pointer-events-none"
                            }`}
            >
                <button
                    type="button"
                    role="switch"
                    aria-checked={permitNetWork}
                    onClick={() => onNetWorkChange(!permitNetWork)}
                    className={`relative w-full flex items-center gap-2.5
                                pl-3 pr-2.5 py-2 rounded-lg text-left
                                cursor-pointer transition-short
                                hover:bg-surface-3
                                ${permitNetWork ? "row-marker" : ""}`}
                >
                    {permitNetWork ? (
                        <GlobeCheck className="w-4 h-4 shrink-0 text-accent" />
                    ) : (
                        <GlobeX className="w-4 h-4 shrink-0 text-fg-subtle" />
                    )}
                    <span className="min-w-0 flex-1 flex flex-col gap-0.5">
                        <span className="truncate text-sm text-fg">
                            联网搜索
                        </span>
                        <span className="truncate text-[11px] text-fg-subtle">
                            {permitNetWork
                                ? "允许检索实时信息"
                                : "仅用模型知识"}
                        </span>
                    </span>
                </button>

                {/* ---------------- Agent ---------------- */}
                <button
                    type="button"
                    role="switch"
                    aria-checked={agentOn}
                    onClick={() => onAgentChange(agentOn ? 0 : 1)}
                    className={`relative w-full flex items-center gap-2.5
                                pl-3 pr-2.5 py-2 rounded-lg text-left
                                cursor-pointer transition-short
                                hover:bg-surface-3
                                ${agentOn ? "row-marker" : ""}`}
                >
                    <Sparkle
                        className={`w-4 h-4 shrink-0 ${agentOn ? "text-accent" : "text-fg-subtle"}`}
                    />
                    <span className="min-w-0 flex-1 flex flex-col gap-0.5">
                        <span className="truncate text-sm text-fg">
                            Agent 模式
                        </span>

                        <span className="truncate text-[11px] text-fg-subtle">
                            {agentOn ? "可调用搜索与网页抓取" : "仅普通对话"}
                        </span>
                    </span>
                </button>

                <div className="my-1 mx-3 border-t border-line" />

                {/* ---------------- 推理强度 ---------------- */}
                <div
                    role="radiogroup"
                    aria-label="推理强度"
                    className="px-3 py-2"
                >
                    <div className="flex items-center gap-1.5 mb-2">
                        <ThermometerSun className="w-3.5 h-3.5 shrink-0 text-fg-subtle" />
                        <span className="text-[11px] text-fg-subtle">
                            推理强度
                        </span>
                    </div>

                    <div className="flex gap-1 p-0.5 rounded-lg bg-surface-2">
                        {THINK_OPTIONS.map((opt) => {
                            const isOn = thinkLevel === opt.value;
                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    role="radio"
                                    aria-checked={isOn}
                                    onClick={() =>
                                        onThinkLevelChange(opt.value)
                                    }
                                    title={opt.hint}
                                    className={`flex-1 px-1 py-1.5 rounded-md
                                                text-xs cursor-pointer transition-short
                                                ${
                                                    isOn
                                                        ? "bg-surface text-fg font-medium card-ring"
                                                        : "text-fg-subtle hover:text-fg"
                                                }`}
                                >
                                    {opt.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <p className="px-3 pb-2 pt-1 text-[11px] leading-relaxed text-fg-faint">
                    推理强度越高，模型回复效果越好
                </p>
            </div>
        </div>
    );
}
