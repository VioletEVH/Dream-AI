"use client";
import { ThermometerSun, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useDismiss } from "../hooks/index.js";
import { THINK_OPTIONS, thinkLabel } from "../lib/index.js";

export function ThinkLevelSelect({ value, onChange, returnFocusRef }) {
    const [isOpen, setIsOpen] = useState(false);
    const triggerRef = useRef(null);
    const panelRef = useRef(null);

    const boxRef = useDismiss(isOpen, () => setIsOpen(false));

    useEffect(() => {
        if (!isOpen) return;
        panelRef.current?.focus();
    }, [isOpen]);

    const close = (focusTarget) => {
        setIsOpen(false);
        if (focusTarget === "trigger") triggerRef.current?.focus();
        if (focusTarget === "input") returnFocusRef?.current?.focus();
    };

    const handleSelect = (level) => {
        onChange(level);
        close("input");
    };

    const handleKeyDown = (e) => {
        if (e.key === "Escape") {
            e.stopPropagation();
            close("trigger");
        }
    };

    return (
        <div ref={boxRef} className="relative">
            {/* ---------------- 触发按钮 ---------------- */}
            <button
                ref={triggerRef}
                type="button"
                onClick={() => (isOpen ? close("trigger") : setIsOpen(true))}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                aria-label={`推理强度，当前为${thinkLabel(value)}`}
                className={`group flex items-center gap-2 px-2 py-1.5 rounded-lg
                            cursor-pointer transition-short
                            hover:bg-surface-3 hover:text-fg
                            ${isOpen ? "bg-surface-3 text-fg" : "text-fg-subtle"}`}
            >
                <ThermometerSun className="w-4.5 h-4.5 shrink-0" />
                <span>Thinking</span>

                <span className="text-accent">{thinkLabel(value)}</span>
            </button>

            {/* ---------------- 浮层 ----------------*/}
            <div
                ref={panelRef}
                role="listbox"
                aria-label="推理强度"
                tabIndex={-1}
                onKeyDown={handleKeyDown}
                className={`absolute bottom-[calc(100%_+_0.375rem)] left-1/2 -translate-x-1/2 z-30
                            w-56 max-w-[calc(100vw_-_2rem)]
                            rounded-xl float-panel p-1 outline-none
                            transition-short
                            ${
                                isOpen
                                    ? "opacity-100 pointer-events-auto"
                                    : "opacity-0 translate-y-1 pointer-events-none"
                            }`}
            >
                {THINK_OPTIONS.map((opt) => {
                    const isOn = opt.value === value;
                    return (
                        <button
                            key={opt.value}
                            type="button"
                            role="option"
                            aria-selected={isOn}
                            onClick={() => handleSelect(opt.value)}
                            className={`w-full flex items-start gap-2 px-2.5 py-2 rounded-lg
                                        text-left cursor-pointer transition-short
                                        hover:bg-surface-3`}
                        >
                            <Check
                                className={`w-4 h-4 mt-0.5 shrink-0 text-accent
                                            ${isOn ? "visible" : "invisible"}`}
                            />
                            <span className="min-w-0 flex-1 flex flex-col gap-0.5">
                                <span
                                    className={`text-sm ${isOn ? "text-accent font-medium" : "text-fg"}`}
                                >
                                    {opt.label}
                                </span>
                                <span className="text-[11px] text-fg-subtle">
                                    {opt.hint}
                                </span>
                            </span>
                        </button>
                    );
                })}

                <p className="px-2.5 pb-1.5 pt-1 text-[11px] leading-relaxed text-fg-faint">
                    推理强度越高，模型回复效果越好
                </p>
            </div>
        </div>
    );
}
