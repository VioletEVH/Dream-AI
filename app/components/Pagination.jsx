"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";

function buildPageList(page, totalPages, span = 1) {
    if (totalPages <= 5 + span * 2) {
        return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const pages = new Set([1, totalPages]);

    // 当前页左右各 span 页
    for (let i = page - span; i <= page + span; i++) {
        if (i >= 1 && i <= totalPages) pages.add(i);
    }

    const sorted = [...pages].sort((a, b) => a - b);

    // 相邻两个页码之间有断层就插省略号
    const result = [];
    sorted.forEach((p, i) => {
        if (i > 0 && p - sorted[i - 1] > 1) result.push("...");
        result.push(p);
    });

    return result;
}

export function Pagination({ page, totalPages, total, onChange, className }) {
    if (!totalPages || totalPages <= 1) return null;

    const pageList = buildPageList(page, totalPages);

    const go = (target) => {
        if (target < 1 || target > totalPages || target === page) return;
        onChange(target);
    };

    const btn =
        "flex-center w-9 h-9 rounded-lg cursor-pointer transition-short select-none";

    return (
        <div className={`flex items-center justify-between gap-4 ${className}`}>
            <p className="text-sm text-fg-subtle whitespace-nowrap">
                共 {total} 条 · 第 {page} / {totalPages} 页
            </p>

            <div className="flex items-center gap-1">
                {/* 上一页 */}
                <div
                    onClick={() => go(page - 1)}
                    className={`${btn} ${
                        page === 1
                            ? "text-fg-faint pointer-events-none"
                            : "text-fg hover:bg-accent hover:text-on-accent"
                    }`}
                >
                    <ChevronLeft className="scale-90" />
                </div>

                {pageList.map((item, index) =>
                    item === "..." ? (
                        <span
                            key={`gap-${index}`}
                            className="flex-center w-9 h-9 text-fg-faint select-none"
                        >
                            ···
                        </span>
                    ) : (
                        <div
                            key={item}
                            onClick={() => go(item)}
                            className={`${btn} ${
                                item === page
                                    ? "bg-accent text-on-accent card-ring-strong"
                                    : "text-fg-muted hover:bg-surface-2 hover:text-fg"
                            }`}
                        >
                            {item}
                        </div>
                    ),
                )}

                {/* 下一页 */}
                <div
                    onClick={() => go(page + 1)}
                    className={`${btn} ${
                        page === totalPages
                            ? "text-fg-faint pointer-events-none"
                            : "text-fg hover:bg-accent hover:text-on-accent"
                    }`}
                >
                    <ChevronRight className="scale-90" />
                </div>
            </div>
        </div>
    );
}
