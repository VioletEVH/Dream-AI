import { useState, useEffect, useRef, useCallback } from "react";

/**
 * 自定义滚动条 hook。
 *
 * @param {React.RefObject} containerRef  被滚动的容器
 * @returns {{ thumbTop, thumbHeight, handleThumbMouseDown }}
 */
export function useScrollbar(containerRef) {
    const [thumb, setThumb] = useState({ top: 0, height: 20 });
    const trackRef = useRef(null);
    const drag = useRef(null); // { startY, startScrollTop }

    // 根据容器当前滚动状态重新计算滑块
    const update = useCallback(() => {
        const el = containerRef.current;
        if (!el) return;
        const { scrollTop, scrollHeight, clientHeight } = el;
        if (scrollHeight <= clientHeight) {
            // 内容没有溢出，不需要滚动条
            setThumb({ top: 0, height: 100 });
            return;
        }
        setThumb({
            top: (scrollTop / scrollHeight) * 100,
            height: Math.max((clientHeight / scrollHeight) * 100, 5), // 最小 5%，别让滑块太小
        });
    }, [containerRef]);

    // 监听容器滚动 + 内容变化
    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        update();
        el.addEventListener("scroll", update, { passive: true });
        // ResizeObserver 监听内容高度变化（消息追加时）
        const ro = new ResizeObserver(update);
        ro.observe(el);
        return () => {
            el.removeEventListener("scroll", update);
            ro.disconnect();
        };
    }, [containerRef, update]);

    // 按下滑块时开始拖动
    const handleThumbMouseDown = useCallback(
        (e) => {
            e.preventDefault(); // 防止拖动时选中文字
            drag.current = {
                startY: e.clientY,
                startScrollTop: containerRef.current?.scrollTop ?? 0,
            };
        },
        [containerRef],
    );

    // 拖动中 / 松开 —— 挂在 document 上，鼠标滑出滑块也不会丢失
    useEffect(() => {
        const onMove = (e) => {
            if (!drag.current) return;
            const el = containerRef.current;
            const track = trackRef.current;
            if (!el || !track) return;

            const deltaY = e.clientY - drag.current.startY;
            const trackHeight = track.getBoundingClientRect().height;

            // 鼠标移动的像素 → 对应多少滚动距离
            const scrollDelta = (deltaY / trackHeight) * el.scrollHeight;
            el.scrollTop = drag.current.startScrollTop + scrollDelta;
        };

        const onUp = () => {
            drag.current = null;
        };

        document.addEventListener("mousemove", onMove);
        document.addEventListener("mouseup", onUp);
        return () => {
            document.removeEventListener("mousemove", onMove);
            document.removeEventListener("mouseup", onUp);
        };
    }, [containerRef]);

    return { thumb, trackRef, handleThumbMouseDown };
}
