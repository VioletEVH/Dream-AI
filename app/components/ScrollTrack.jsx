"use client";
import { useScrollbar } from "../hooks/index.js";

/**
 * 自定义滚动条组件。
 * 放在滚动容器的父级里，absolute 定位贴右边。
 */
export function ScrollTrack({ containerRef }) {
    const { thumb, trackRef, handleThumbMouseDown } =
        useScrollbar(containerRef);

    // 内容没有溢出时（滑块占满）不显示
    if (thumb.height >= 100) return null;

    return (
        <div
            ref={trackRef}
            className="absolute right-1 top-2 bottom-2 w-1.5 rounded-full
                       bg-transparent z-10"
        >
            <div
                onMouseDown={handleThumbMouseDown}
                className="absolute w-full rounded-full bg-line-strong
                           hover:bg-fg-subtle cursor-grab active:cursor-grabbing
                           transition-colors duration-150"
                style={{
                    top: `${thumb.top}%`,
                    height: `${thumb.height}%`,
                }}
            />
        </div>
    );
}
