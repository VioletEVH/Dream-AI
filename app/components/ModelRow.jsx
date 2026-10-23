"use client";
import { Image as ImageIcon } from "lucide-react";
import { splitRate, formatContext } from "../lib/index.js";

const ROW_GRID = `grid items-baseline gap-x-3
    grid-cols-[minmax(0,1fr)_3.25rem_3.25rem_3.25rem]
    sm:grid-cols-[minmax(0,1fr)_4rem_4rem_4rem]`;

export function ModelRow({ model }) {
    const { label, message, contextWindow, creditRate, vision } = model;

    const ctx = formatContext(contextWindow);

    const rate = splitRate(creditRate);

    return (
        <div
            className="group px-1 py-3.5
                       transition-short hover:bg-surface/60"
        >
            <div className={ROW_GRID}>
                <div className="min-w-0 flex items-baseline gap-2">
                    <span className="truncate text-fg" title={label}>
                        {label}
                    </span>

                    {vision && (
                        <span
                            title="支持图片输入"
                            className="shrink-0 inline-flex items-center gap-1
                                       px-1.5 py-0.5 rounded-md
                                       text-[11px] text-mint bg-surface-2"
                        >
                            <ImageIcon className="w-3 h-3" />
                            可看图
                        </span>
                    )}
                </div>

                <span className="text-right tabular-nums text-sm text-fg-muted">
                    {ctx ?? "—"}
                </span>

                {rate.free ? (
                    <span className="col-span-2 text-right text-sm text-success">
                        免费
                    </span>
                ) : rate.unknown ? (
                    <span className="col-span-2 text-right text-sm text-fg-faint">
                        价格待定
                    </span>
                ) : (
                    <>
                        <span className="text-right tabular-nums text-sm text-token-in">
                            {rate.input}
                        </span>

                        <span className="text-right tabular-nums text-sm text-token-out">
                            {rate.output}
                        </span>
                        <span className="text-right tabular-nums text-sm text-token-out">
                            {rate.score}
                        </span>
                    </>
                )}
            </div>

            {message && (
                <p className="mt-1 text-xs leading-relaxed text-fg-subtle pr-2 sm:pr-36">
                    {message}
                </p>
            )}
        </div>
    );
}

export function ModelRowHeader() {
    return (
        <div
            className={`${ROW_GRID} px-1 pb-2
                        text-[11px] text-fg-subtle`}
        >
            <span className="min-w-0">模型</span>
            <span className="text-right">上下文</span>
            <span className="text-right">输入</span>
            <span className="text-right">输出</span>
        </div>
    );
}
