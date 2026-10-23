"use client";
import { ProviderIcon } from "./ProviderIcon.jsx";

export function ModelBrand({ providers, value, onChange, className = "" }) {
    return (
        <div
            role="radiogroup"
            aria-label="模型厂商"
            /* flex-wrap：厂商多了（或窗口窄）要能换行。
             * 不写的话四个厂商在手机上会把这个槽撑出屏幕，
             * 而槽有底色，撑出去就是一条横向溢出的色带。 */
            className={`inline-flex flex-wrap items-center gap-1
                        p-1 rounded-xl bg-surface-2 ${className}`}
        >
            {providers.map((p) => {
                const isOn = p.id === value;
                return (
                    <button
                        key={p.id}
                        type="button"
                        role="radio"
                        aria-checked={isOn}
                        onClick={() => onChange(p.id)}
                        /* 图标进来之后左右 padding 从 3.5 收到 3：
                         * 一个胶囊里的内容从 1 块变成 2 块，内边距不动的话整组会变宽一截，
                         * 窄屏下本来刚好一行的四个厂商会被挤到换行。 */
                        className={`flex items-center gap-1.5
                                    px-3 py-1.5 rounded-lg
                                    text-sm whitespace-nowrap cursor-pointer
                                    transition-short
                                    ${
                                        isOn
                                            ? "bg-surface text-fg font-medium card-ring"
                                            : "text-fg-muted hover:text-fg"
                                    }`}
                    >
                        <ProviderIcon
                            providerId={p.id}
                            providerName={p.name}
                            size={16}
                        />
                        {p.name}
                    </button>
                );
            })}
        </div>
    );
}
