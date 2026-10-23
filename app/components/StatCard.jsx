const TONE_CLASS = {
    default: "text-fg",
    positive: "text-success",
    negative: "text-danger",
    accent: "text-accent-hover",
    model: "text-model",
    mint: "text-mint",
    warning: "text-warning",
    info: "text-info",
    muted: "text-fg-subtle",
};

export function StatCard({ label, value, tone = "default", icon: Icon, hint }) {
    return (
        <div
            className="group flex flex-col gap-2 px-5 py-4
                       rounded-2xl bg-surface card-ring
                       transition-short hover:card-ring-strong hover:-translate-y-0.5"
        >
            {/* 标签行 */}
            <div className="flex items-center gap-2 text-xs text-fg-subtle">
                {Icon && <Icon className="w-3.5 h-3.5" />}
                <span>{label}</span>
            </div>

            {/* 数值行 */}
            <div className="flex items-baseline gap-2">
                <span
                    className={`text-2xl leading-none tabular-nums ${TONE_CLASS[tone] ?? TONE_CLASS.default}`}
                >
                    {value ?? "—"}
                </span>
                {hint && <span className="text-xs text-fg-faint">{hint}</span>}
            </div>
        </div>
    );
}
