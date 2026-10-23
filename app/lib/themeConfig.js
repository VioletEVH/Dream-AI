import { Moon, Sun, Monitor } from "lucide-react";

export const THEMES = {
    DARK: "dark",
    LIGHT: "light",
};

export const THEME_PREFERENCE = {
    ...THEMES,
    SYSTEM: "system",
};

export const THEME_STORAGE_KEY = "ai-agent:theme";

export const DEFAULT_THEME_PREFERENCE = THEME_PREFERENCE.SYSTEM;

export const themeOptions = [
    { id: THEME_PREFERENCE.DARK, label: "", icon: Moon },
    { id: THEME_PREFERENCE.LIGHT, label: "", icon: Sun },
    { id: THEME_PREFERENCE.SYSTEM, label: "", icon: Monitor },
];

export const CHART_COLOR_TOKENS = [
    "--color-chart-1",
    "--color-chart-2",
    "--color-chart-3",
    "--color-chart-4",
    "--color-chart-5",
];

export const CHART_UI_TOKENS = {
    axis: "--color-fg-subtle",
    grid: "--color-line",
    tooltipBg: "--color-surface-2",
    tooltipBorder: "--color-line-strong",
    text: "--color-fg",
};
