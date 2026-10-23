"use client";
import { useTheme } from "../context/index.js";
import { themeOptions } from "../lib/index.js";

export function ThemeSwitch({ className = "", compact = false }) {
    const { theme, setTheme } = useTheme();

    return (
        <div
            role="radiogroup"
            aria-label="主题"
            className={`flex items-center gap-1 p-1 rounded-xl bg-surface card-ring ${className}`}
        >
            {themeOptions.map(({ id, label, icon: Icon }) => {
                const active = theme === id;
                return (
                    <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        title={label}
                        onClick={() => setTheme(id)}
                        className={`flex items-center justify-center gap-1.5
                                    ${compact ? "w-8 h-8" : "flex-1 px-3 h-8"}
                                    rounded-lg text-xs cursor-pointer transition-short
                                    ${
                                        active
                                            ? "bg-accent text-on-accent"
                                            : "text-fg-muted hover:text-fg hover:bg-surface-2"
                                    }`}
                    >
                        <Icon className="w-4 h-4 shrink-0" />
                        {!compact && label}
                    </button>
                );
            })}
        </div>
    );
}
