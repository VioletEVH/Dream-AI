"use client";
import { useLayoutEffect, useRef } from "react";

export function useAutoResize(value, { maxRows = 8 } = {}) {
    const ref = useRef(null);

    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;

        const styles = window.getComputedStyle(el);
        const lineHeight =
            parseFloat(styles.lineHeight) ||
            parseFloat(styles.fontSize) * 1.5 ||
            24;

        // padding 和边框不属于"内容高度"，但属于元素高度，
        // 算 maxHeight 时必须加回来，否则上限会比预期矮
        const extra =
            parseFloat(styles.paddingTop) +
            parseFloat(styles.paddingBottom) +
            parseFloat(styles.borderTopWidth) +
            parseFloat(styles.borderBottomWidth);

        const maxHeight = lineHeight * maxRows + extra;

        // 塌缩
        el.style.height = "auto";

        // 取内容高度
        const next = Math.min(el.scrollHeight, maxHeight);
        el.style.height = `${next}px`;

        // 到顶了才允许内部滚动；没到顶时关掉滚动条，
        // 否则 Windows 上会一直占着一条滚动条的宽度
        el.style.overflowY = el.scrollHeight > maxHeight ? "auto" : "hidden";
    }, [value, maxRows]);

    return ref;
}
