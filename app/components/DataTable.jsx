const TONE_CLASS = {
    default: "text-fg",
    muted: "text-fg-muted",
    subtle: "text-fg-subtle",
    positive: "text-success",
    negative: "text-danger",
    model: "text-model",
    mint: "text-mint",
    tokenIn: "text-token-in",
    tokenOut: "text-token-out",
};

const ALIGN_CLASS = {
    left: "text-left",
    center: "text-center",
    right: "text-right",
};

export function DataTable({
    columns,
    rows,
    rowKey,
    loading = false,
    skeletonRows = 5,
    empty,
    className = "",
}) {
    return (
        <div
            className={`w-full rounded-2xl bg-surface card-ring overflow-hidden ${className}`}
        >
            <div className="w-full overflow-x-auto scrollbar-hide">
                <table className="w-full table-fixed border-collapse min-w-3xl">
                    <colgroup>
                        {columns.map((col) => (
                            <col key={col.key} style={{ width: col.width }} />
                        ))}
                    </colgroup>

                    <thead>
                        <tr className="border-b border-line">
                            {columns.map(
                                ({ key, label, icon: Icon, align }) => (
                                    <th
                                        key={key}
                                        scope="col"
                                        className={`px-4 py-4 text-sm font-normal text-fg-muted
                                                ${ALIGN_CLASS[align] ?? ALIGN_CLASS.center}`}
                                    >
                                        <span
                                            className={`inline-flex items-center gap-2 ${
                                                align === "left"
                                                    ? ""
                                                    : align === "right"
                                                      ? "flex-row-reverse"
                                                      : ""
                                            }`}
                                        >
                                            {Icon && (
                                                <Icon className="w-4 h-4 shrink-0" />
                                            )}
                                            {label}
                                        </span>
                                    </th>
                                ),
                            )}
                        </tr>
                    </thead>

                    <tbody>
                        {loading &&
                            Array.from({ length: skeletonRows }, (_, i) => (
                                <tr
                                    key={`skeleton-${i}`}
                                    className="border-b border-line/60"
                                >
                                    {columns.map((col) => (
                                        <td key={col.key} className="px-4 py-5">
                                            <div className="h-3 rounded bg-surface-3 animate-pulse" />
                                        </td>
                                    ))}
                                </tr>
                            ))}

                        {!loading &&
                            rows.map((row, rowIndex) => (
                                <tr
                                    key={rowKey ? rowKey(row) : rowIndex}
                                    className="border-b border-line/60 last:border-b-0
                                               transition-short hover:bg-surface-2"
                                >
                                    {columns.map((col) => {
                                        const content = col.render
                                            ? col.render(row)
                                            : row[col.key];

                                        const tone =
                                            typeof col.tone === "function"
                                                ? col.tone(row)
                                                : col.tone;

                                        return (
                                            <td
                                                key={col.key}
                                                className={`px-4 py-5 text-sm tabular-nums truncate
                                                    ${ALIGN_CLASS[col.align] ?? ALIGN_CLASS.center}
                                                    ${TONE_CLASS[tone] ?? TONE_CLASS.default}`}
                                            >
                                                {content}
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}

                        {!loading && rows.length === 0 && (
                            <tr>
                                <td colSpan={columns.length} className="py-16">
                                    {empty}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
