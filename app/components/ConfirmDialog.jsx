"use client";
import { useEffect, useId, useRef } from "react";
import { Modal } from "./Modal.jsx";

function StatusLine({ status }) {
    if (status === "idle") return null;

    const isLoading = status === "loading";
    const isSuccess = status === "success";

    return (
        <div className="absolute top-0 left-0 right-0 h-[1.5px] overflow-hidden">
            <div
                style={{
                    background: isLoading
                        ? "var(--color-accent)"
                        : isSuccess
                          ? "var(--color-success)"
                          : "var(--color-danger)",
                }}
                className={
                    isLoading
                        ? "h-full w-1/3 dialog-sweep"
                        : "h-full w-full origin-left dialog-settle"
                }
            />
        </div>
    );
}

const BTN = {
    base: "h-9 inline-flex items-center justify-center px-4 rounded-[10px] text-[13px] cursor-pointer select-none transition-[background-color,color,opacity] duration-150 ease-linear disabled:cursor-not-allowed disabled:opacity-40",

    ghost: "text-fg-muted hover:bg-surface-2 hover:text-fg",

    primary: "bg-fg text-bg hover:opacity-85",
    danger: "bg-danger text-white hover:opacity-85",
};

export function ConfirmDialog({
    open,
    status = "idle",
    title,
    message,
    confirmText = "确认",
    cancelText = "取消",
    loadingText = "处理中",
    tone = "default", // "default" | "danger"
    canRetry = false,
    autoCloseDelay = 0, // 成功后自动关闭的毫秒数，0 = 不自动关
    placement = "center", // "center" | "sheet"（手机上从底部升起）
    onConfirm,
    onRetry,
    onAbort,
    onClose,
    children, // 需要塞额外内容（比如"同时删除附件"的勾选）时用
}) {
    const titleId = useId();
    const descId = useId();

    const isLoading = status === "loading";
    const isSuccess = status === "success";
    const isFailed = status === "error" || status === "timeout";
    const isIdle = !isLoading && !isSuccess && !isFailed;

    const closeRef = useRef(onClose);
    useEffect(() => {
        closeRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        if (!open || !isSuccess || !autoCloseDelay) return;
        const timer = setTimeout(() => closeRef.current?.(), autoCloseDelay);
        return () => clearTimeout(timer);
    }, [open, isSuccess, autoCloseDelay]);

    return (
        <Modal
            open={open}
            onClose={onClose}
            dismissible={!isLoading}
            placement={placement}
            labelledBy={titleId}
        >
            <StatusLine status={status} />

            <div className="p-7" aria-busy={isLoading || undefined}>
                <h2
                    id={titleId}
                    className="text-[1.0625rem] font-medium tracking-[-0.011em] text-fg"
                >
                    {title}
                </h2>

                {message && (
                    <p
                        id={descId}
                        role="status"
                        aria-live="polite"
                        className="mt-2 text-[0.8125rem] leading-[1.65] text-fg-muted"
                    >
                        {message}
                    </p>
                )}

                {children && <div className="mt-5">{children}</div>}

                <div className="mt-7 flex items-center justify-end gap-1.5">
                    {isLoading && (
                        <>
                            <span className="mr-auto text-[0.8125rem] text-fg-subtle">
                                {loadingText}
                            </span>
                            {onAbort && (
                                <button
                                    type="button"
                                    onClick={onAbort}
                                    className={`${BTN.base} ${BTN.ghost}`}
                                >
                                    取消请求
                                </button>
                            )}
                        </>
                    )}

                    {isSuccess && (
                        <button
                            type="button"
                            data-autofocus
                            onClick={onClose}
                            className={`${BTN.base} ${BTN.primary}`}
                        >
                            完成
                        </button>
                    )}

                    {isFailed && (
                        <>
                            <button
                                type="button"
                                onClick={onClose}
                                className={`${BTN.base} ${BTN.ghost}`}
                            >
                                关闭
                            </button>
                            {canRetry && onRetry && (
                                <button
                                    type="button"
                                    data-autofocus
                                    onClick={onRetry}
                                    className={`${BTN.base} ${BTN.primary}`}
                                >
                                    重试
                                </button>
                            )}
                        </>
                    )}

                    {isIdle && (
                        <>
                            <button
                                type="button"
                                onClick={onClose}
                                {...(tone === "danger"
                                    ? { "data-autofocus": true }
                                    : {})}
                                className={`${BTN.base} ${BTN.ghost}`}
                            >
                                {cancelText}
                            </button>
                            <button
                                type="button"
                                onClick={onConfirm}
                                {...(tone === "danger"
                                    ? {}
                                    : { "data-autofocus": true })}
                                className={`${BTN.base} ${
                                    tone === "danger" ? BTN.danger : BTN.primary
                                }`}
                            >
                                {confirmText}
                            </button>
                        </>
                    )}
                </div>
            </div>
        </Modal>
    );
}
