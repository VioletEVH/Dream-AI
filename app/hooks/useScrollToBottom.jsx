"use client";
import { useState, useEffect, useCallback, useRef } from "react";

export function useScrollToBottom(deps = []) {
    const ref = useRef(null);

    const [node, setNode] = useState(null);
    const setRef = useCallback((el) => {
        ref.current = el;
        setNode(el);
    }, []);

    const [showButton, setShowButton] = useState(false);
    const [follow, setFollow] = useState(true);

    // 贴在底部距离
    const NEAR_BOTTOM = 15;

    // 开始显示距离
    const FAR_ENOUGH = 200;

    useEffect(() => {
        const el = node;
        if (!el) return;

        const handleScroll = () => {
            const distance = el.scrollHeight - el.clientHeight - el.scrollTop;
            setShowButton(distance > FAR_ENOUGH);
            setFollow(distance < NEAR_BOTTOM);
        };

        handleScroll();

        el.addEventListener("scroll", handleScroll, { passive: true });
        return () => el.removeEventListener("scroll", handleScroll);
    }, [node]);

    // 内容变化时跟随到底部（仅当用户还贴在底部）
    useEffect(() => {
        if (!follow) return;
        const el = ref.current;
        if (!el) return;
        el.scrollTop = el.scrollHeight;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [follow, ...deps]);

    const scrollToBottom = useCallback(() => {
        const el = ref.current;
        if (!el) return;
        el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
        setFollow(true);
    }, []);

    return { ref: setRef, showButton, scrollToBottom };
}
