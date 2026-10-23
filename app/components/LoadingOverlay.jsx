"use client";
import { useState, useEffect, useRef, useMemo } from "react";
export function LoadingOverlay({
    visible,
    title,
    message,
    isLoading,
    isSuccess,
    onClose,
    onRetry,
    onAbort,
    isRetried,
}) {
    const [isAnimated, setIsAnimated] = useState(null);
    const [shouldRender, setShouldRender] = useState(visible);
    const loadingAnimateRef = useRef(null);
    const messageClass = (() => {
        if (isLoading) return "loading-loading-message";
        if (isSuccess) {
            return "loading-success-message";
        } else {
            return "loading-failed-message";
        }
    })();
    useEffect(() => {
        if (visible) {
            requestAnimationFrame(() => {
                setShouldRender(true);
                requestAnimationFrame(() => {
                    setIsAnimated(true);
                });
            });
        } else {
            requestAnimationFrame(() => {
                setIsAnimated(false);
            });
        }
    }, [visible]);
    useEffect(() => {
        const el = loadingAnimateRef.current;
        if (!el) return;
        const handleTransitionEnd = (e) => {
            if (e.target !== el) return;
            if (e.propertyName === "opacity") {
                if (!isAnimated) {
                    // 中间变量卸载dom
                    setShouldRender(false);
                }
            }
        };
        el.addEventListener("transitionend", handleTransitionEnd);
        return () =>
            el.removeEventListener("transitionend", handleTransitionEnd);
    }, [isAnimated]);

    if (!shouldRender) return null;
    return (
        <div className="w-full fixed inset-0 flex justify-center items-center z-999">
            <div
                ref={loadingAnimateRef}
                className={`relative w-full max-w-100 h-full max-h-46 rounded-md bg-surface shadow-[0_0_0.5px_0.5px_var(--color-fg-subtle)] overflow-hidden
                        flex justify-center items-center
                        loading-enter
                    ${isAnimated ? "loading-fadein" : "loading-fadeout"}
                        `}
            >
                {/* 状态 */}
                <span
                    className={`absolute top-[4%] left-[5%] text-[18px] text-fg `}
                >
                    {title}
                </span>
                {/* 详细日志 */}
                <span
                    className={`text-[20px] pointer-events-none
          ${messageClass}`}
                >
                    {message}
                </span>

                {/* 交互按钮 */}
                <div
                    onClick={
                        isSuccess ? onClose : isRetried ? onRetry : onClose
                    }
                    className={`
            flex justify-center items-center gap-2 py-1 px-4
            absolute bottom-[8%] right-[2%] text-md cursor-pointer  rounded-sm bg-accent-weak text-on-accent
            transition-all duration-150 ease-linear hover:bg-accent-soft hover:text-on-accent
          ${isLoading && !isRetried ? "loading-click-no" : "loading-click-yes"} `}
                >
                    {isLoading && <span className="loading-spin">{"↻"}</span>}
                    <span>
                        {isSuccess ? "OK" : isRetried ? "retry" : "commit"}
                    </span>
                </div>
                <div
                    onClick={isSuccess ? onClose : onAbort}
                    className="absolute top-[1%] right-[1%] text-xl cursor-pointer py-1 px-4 rounded-xs
                         transition-all duration-150 ease-linear hover:bg-danger hover:text-surface"
                >
                    ×
                </div>
            </div>
        </div>
    );
}
