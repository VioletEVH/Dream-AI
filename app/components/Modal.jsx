"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const DURATION = { in: 220, out: 130 };

const EASE = {
    out: "cubic-bezier(0.16, 1, 0.3, 1)",
    in: "cubic-bezier(0.4, 0, 1, 1)",
};

const layerStack = [];

let lockCount = 0;

const FOCUSABLE = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    '[tabindex]:not([tabindex="-1"])',
].join(",");

export function Modal({
    open,
    onClose,
    dismissible = true, // false 时 Esc / 点遮罩都不关（请求在飞的时候用）
    placement = "center", // "center" 居中卡片 | "sheet" 从底部升起
    labelledBy, // 标题元素的 id，读屏软件靠它念出"这是什么弹层"
    className = "",
    children,
}) {
    const [rendered, setRendered] = useState(false);
    const [shown, setShown] = useState(false);

    const panelRef = useRef(null);
    const restoreRef = useRef(null);
    const idRef = useRef({}); // 这一层在 layerStack 里的身份牌

    useEffect(() => {
        if (!open) return;
        const raf = requestAnimationFrame(() => setRendered(true));
        return () => cancelAnimationFrame(raf);
    }, [open]);

    useEffect(() => {
        if (!rendered || !open) return;
        const raf = requestAnimationFrame(() => setShown(true));
        return () => cancelAnimationFrame(raf);
    }, [rendered, open]);

    useEffect(() => {
        if (open) return;
        const raf = requestAnimationFrame(() => setShown(false));
        const timer = setTimeout(() => setRendered(false), DURATION.out);
        return () => {
            cancelAnimationFrame(raf);
            clearTimeout(timer);
        };
    }, [open]);

    useEffect(() => {
        if (!rendered) return;
        const id = idRef.current; // ★ 复制出来：清理函数跑的时候 ref 可能已经变了

        lockCount += 1;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        layerStack.push(id);

        restoreRef.current = document.activeElement;

        return () => {
            lockCount -= 1;

            if (lockCount === 0) document.body.style.overflow = prevOverflow;

            const i = layerStack.indexOf(id);
            if (i > -1) layerStack.splice(i, 1);

            restoreRef.current?.focus?.();
        };
    }, [rendered]);

    useEffect(() => {
        if (!rendered) return;

        const panel = panelRef.current;
        (panel?.querySelector("[data-autofocus]") || panel)?.focus();
    }, [rendered]);

    useEffect(() => {
        if (!rendered) return;
        const id = idRef.current;

        const handleKeyDown = (e) => {
            if (layerStack[layerStack.length - 1] !== id) return;

            if (e.key === "Escape") {
                if (!dismissible) return;
                e.stopPropagation();
                onClose?.();
                return;
            }
            if (e.key !== "Tab") return;

            const all = panelRef.current?.querySelectorAll(FOCUSABLE);
            const items = Array.from(all || []).filter(
                (n) => n.offsetParent !== null, // 滤掉隐藏的
            );

            if (items.length === 0) {
                e.preventDefault(); // 面板里没东西可聚焦，就把焦点钉住
                return;
            }

            const first = items[0];
            const last = items[items.length - 1];
            const active = document.activeElement;

            if (
                e.shiftKey &&
                (active === first || active === panelRef.current)
            ) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && active === last) {
                e.preventDefault();
                first.focus();
            }
        };

        // 捕获阶段：抢在页面里其他 Esc 快捷键之前处理
        document.addEventListener("keydown", handleKeyDown, true);
        return () =>
            document.removeEventListener("keydown", handleKeyDown, true);
    }, [rendered, dismissible, onClose]);

    if (!rendered) return null;

    const isSheet = placement === "sheet";

    return createPortal(
        <div
            className={`fixed inset-0 z-999 flex justify-center p-4 sm:p-6
                ${isSheet ? "items-end" : "items-center"}`}
            onMouseDown={(e) => {
                if (e.target !== e.currentTarget) return;
                if (dismissible) onClose?.();
            }}
        >
            <div
                style={{
                    transitionDuration: `${shown ? DURATION.in : DURATION.out}ms`,
                }}
                className={`absolute inset-0 pointer-events-none
                    bg-black/45 backdrop-blur-[3px]
                    transition-opacity ease-linear motion-reduce:transition-none
                    ${shown ? "opacity-100" : "opacity-0"}`}
            />

            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={labelledBy}
                tabIndex={-1}
                style={{
                    transitionDuration: `${shown ? DURATION.in : DURATION.out}ms`,
                    transitionTimingFunction: shown ? EASE.out : EASE.in,
                }}
                className={`relative w-full outline-none overflow-hidden dialog-panel
                    transition-[opacity,transform] motion-reduce:transition-none
                    ${isSheet ? "max-w-xl rounded-[22px]" : "max-w-[25rem] rounded-[18px]"}
                    ${
                        shown
                            ? "opacity-100 translate-y-0 scale-100"
                            : isSheet
                              ? "opacity-0 translate-y-8"
                              : "opacity-0 translate-y-2 scale-[0.97]"
                    }
                    ${className}`}
            >
                {children}
            </div>
        </div>,
        document.body,
    );
}
