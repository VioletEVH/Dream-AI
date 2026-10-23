"use client";
import { Sparkles, Check, X } from "lucide-react";
import { useEffect, useState } from "react";

export function DreamToast({
    visible,
    message = "正在处理任务......",
    isPermited = false,
    onAborted,
    onPermited,
}) {
    const [show, setShow] = useState(!visible);

    useEffect(() => {
        if (visible) {
            setShow(true);
        } else {
            setShow(false);
        }
    }, [visible]);

    if (!visible && !show) return null;
    return (
        visible && (
            <div
                className={`w-full px-6 py-4 bg-surface rounded-xl shadow-[0_0_0_1px_var(--color-line-strong)]
                            opacity-0 translate-y-4 scale-y-0 origin-bottom
                            transition-all duration-300 ${show ? "opacity-100 translate-y-0 scale-y-100" : "opacity-0 translate-y-4 scale-y-0"}`}
            >
                <div className="flex flex-col gap-4">
                    <div className="grid grid-cols-[auto_1fr_auto] lg:grid-cols-[auto_auto_1fr_auto] gap-4 ">
                        <span className="agent-notice">
                            <Sparkles />
                        </span>
                        <p className="hidden sm:block">Message : </p>
                        <p className="whitespace-nowrap truncate">{message}</p>
                        {isPermited && (
                            <div className="flex-center gap-2 ">
                                <div
                                    onClick={onPermited}
                                    className="px-3 py-0.5 rounded-lg text-fg-subtle cursor-pointer transition-short
                               hover:bg-surface-3 hover:text-fg"
                                >
                                    <Check></Check>
                                </div>
                                <div
                                    onClick={onAborted}
                                    className="px-3 py-0.5 rounded-lg text-fg-subtle cursor-pointer transition-short
                               hover:bg-surface-3 hover:text-fg"
                                >
                                    <X></X>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        )
    );
}
