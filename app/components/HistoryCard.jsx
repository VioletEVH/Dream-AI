"use client";
import { Trash2, MessagesSquare, Brain, Clock } from "lucide-react";
import { relativeTime, timeCut } from "../lib/index.js";

export function HistoryCard({
    title,
    messageCount,
    lastModel,
    updatedAt,
    createdAt,
    isActive,
    onOpen,
    onDelete,
}) {
    return (
        <div
            onClick={onOpen}
            className={`group relative flex flex-col justify-between
                        h-40 px-5 py-4
                        rounded-2xl bg-surface cursor-pointer overflow-hidden
                        transition-short hover:-translate-y-1 hover:bg-surface-2
                        ${
                            isActive
                                ? "shadow-[0_0_0_2px_var(--color-accent)]"
                                : "shadow-[0_0_0_2px_var(--color-surface-3)] hover:shadow-[0_0_0_2px_var(--color-line-strong)]"
                        }`}
        >
            <div className="absolute -top-16 -left-16 w-32 h-32 rounded-full bg-accent opacity-10 blur-2xl pointer-events-none" />

            {/* ===== 标题 ===== */}
            <div className="relative z-10">
                <p
                    className="text-fg text-[15px] leading-6 line-clamp-2 pr-8"
                    title={title}
                >
                    {title}
                </p>
                <p className="mt-2 text-xs text-fg-subtle">
                    创建于 {timeCut(createdAt)}
                </p>
            </div>

            {/* ===== 底部元信息 ===== */}
            <div className="relative z-10 flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1 text-mint">
                    <MessagesSquare className="w-3.5 h-3.5" />
                    {messageCount}
                </span>

                {lastModel && (
                    <span
                        className="flex items-center gap-1 text-model truncate max-w-[45%]"
                        title={lastModel}
                    >
                        <Brain className="w-3.5 h-3.5 shrink-0" />
                        {lastModel}
                    </span>
                )}

                <span className="flex items-center gap-1 text-fg-subtle ml-auto">
                    <Clock className="w-3.5 h-3.5" />
                    {relativeTime(updatedAt)}
                </span>
            </div>

            <div
                onClick={onDelete}
                className="absolute top-3 right-3 z-20 p-1.5 rounded-lg
                           opacity-0 pointer-events-none
                           group-hover:opacity-100 group-hover:pointer-events-auto
                           transition-short
                           hover:bg-danger-soft text-fg-subtle hover:text-danger"
            >
                <Trash2 className="w-4 h-4" />
            </div>
        </div>
    );
}
