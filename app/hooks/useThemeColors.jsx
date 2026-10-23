"use client";
import { useEffect, useState } from "react";
import { useTheme } from "../context/ThemeContext.jsx";
import { CHART_COLOR_TOKENS, CHART_UI_TOKENS } from "../lib/themeConfig.js";

export function useThemeColors() {
    const { resolvedTheme } = useTheme();

    const [colors, setColors] = useState({
        chart: [],
        axis: "",
        grid: "",
        tooltipBg: "",
        tooltipBorder: "",
        text: "",
    });

    useEffect(() => {
        const styles = getComputedStyle(document.documentElement);

        const read = (token) => styles.getPropertyValue(token).trim();

        setColors({
            chart: CHART_COLOR_TOKENS.map(read),
            axis: read(CHART_UI_TOKENS.axis),
            grid: read(CHART_UI_TOKENS.grid),
            tooltipBg: read(CHART_UI_TOKENS.tooltipBg),
            tooltipBorder: read(CHART_UI_TOKENS.tooltipBorder),
            text: read(CHART_UI_TOKENS.text),
        });
    }, [resolvedTheme]);

    return colors;
}

export function pickChartColor(chartColors, index, fallback = "#0d7eff") {
    if (!chartColors || chartColors.length === 0) return fallback;
    return chartColors[index % chartColors.length] || fallback;
}
