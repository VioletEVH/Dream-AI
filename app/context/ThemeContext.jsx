"use client";
import {
    createContext,
    useContext,
    useCallback,
    useEffect,
    useState,
} from "react";
import {
    THEMES,
    THEME_PREFERENCE,
    THEME_STORAGE_KEY,
    DEFAULT_THEME_PREFERENCE,
} from "../lib/themeConfig.js";

const ThemeContext = createContext(null);

function getSystemTheme() {
    if (typeof window === "undefined") return THEMES.DARK;
    return window.matchMedia("(prefers-color-scheme: dark)").matches
        ? THEMES.DARK
        : THEMES.LIGHT;
}

function resolveTheme(preference) {
    if (preference === THEME_PREFERENCE.SYSTEM) return getSystemTheme();
    return preference;
}

function readStoredPreference() {
    if (typeof window === "undefined") return DEFAULT_THEME_PREFERENCE;
    try {
        const raw = window.localStorage.getItem(THEME_STORAGE_KEY);

        return Object.values(THEME_PREFERENCE).includes(raw)
            ? raw
            : DEFAULT_THEME_PREFERENCE;
    } catch {
        return DEFAULT_THEME_PREFERENCE;
    }
}

export function ThemeProvider({ children }) {
    const [preference, setPreference] = useState(readStoredPreference);

    // 实际生效的主题（dark / light 二选一）
    const [resolved, setResolved] = useState(() => resolveTheme(preference));

    useEffect(() => {
        document.documentElement.dataset.theme = resolved;
    }, [resolved]);

    useEffect(() => {
        setResolved(resolveTheme(preference));

        try {
            window.localStorage.setItem(THEME_STORAGE_KEY, preference);
        } catch {
            // 存不了就算了，当次会话仍然能用，只是刷新后回到默认。
            // 主题是个锦上添花的功能，不该因为存储失败而中断用户操作。
        }
    }, [preference]);

    useEffect(() => {
        if (preference !== THEME_PREFERENCE.SYSTEM) return;

        const media = window.matchMedia("(prefers-color-scheme: dark)");
        const handleChange = (e) =>
            setResolved(e.matches ? THEMES.DARK : THEMES.LIGHT);

        media.addEventListener("change", handleChange);

        return () => media.removeEventListener("change", handleChange);
    }, [preference]);

    const setTheme = useCallback((next) => {
        if (!Object.values(THEME_PREFERENCE).includes(next)) return;
        setPreference(next);
    }, []);

    const toggleTheme = useCallback(() => {
        setPreference(
            resolveTheme(preference) === THEMES.DARK
                ? THEMES.LIGHT
                : THEMES.DARK,
        );
    }, [preference]);

    const value = {
        theme: preference, // 用户选的（含 system）→ 决定按钮高亮
        resolvedTheme: resolved, // 实际生效的（dark/light）→ 决定图表取色
        setTheme,
        toggleTheme,
    };

    return (
        <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
    );
}

export function useTheme() {
    const theme = useContext(ThemeContext);
    if (!theme) throw new Error("useTheme 必须在 ThemeProvider 内使用");
    return theme;
}
