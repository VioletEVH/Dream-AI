"use client";
import { useEffect, useRef } from "react";
export function useDismiss(isOpen, onDismiss, safeRefs = []) {
    const ref = useRef(null);

    const onDismissRef = useRef(onDismiss);
    const safeRefsRef = useRef(safeRefs);

    useEffect(() => {
        onDismissRef.current = onDismiss;
        safeRefsRef.current = safeRefs;
    });

    useEffect(() => {
        if (!isOpen) return;

        const handlePointerDown = (event) => {
            const el = ref.current;
            if (!el) return;

            if (el.contains(event.target)) return;

            if (
                safeRefsRef.current.some((r) =>
                    r?.current?.contains(event.target),
                )
            ) {
                return;
            }

            onDismissRef.current();
        };

        const handleKeyDown = (event) => {
            if (event.key === "Escape") onDismissRef.current();
        };

        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen]);

    return ref;
}
