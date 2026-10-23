import { useState, useEffect, useRef } from "react";
import { Check, X } from "lucide-react";
export function SecondaryToast({
    visible,
    message,
    isSuccessed,
    onRevoked,
    className,
}) {
    // Dom
    const [shouldRender, setShouldRender] = useState(visible);

    useEffect(() => {
        let id;
        if (visible) {
            requestAnimationFrame(() => setShouldRender(true));
            id = setTimeout(() => {
                onRevoked?.();
            }, 500);
        }
        return () => {
            clearTimeout(id);
        };
    }, [onRevoked, visible]);

    if (!shouldRender) return null;

    const transitionEnd = (e) => {
        if (e.target !== e.currentTarget) return;
        if (e.propertyName !== "opacity") return;
        if (!visible) {
            setShouldRender(false);
        }
    };
    // 图标样式
    const iconStyle = () => {
        return isSuccessed ? "text-success " : "text-danger ";
    };

    return (
        <div
            onTransitionEnd={transitionEnd}
            className={`max-w-md flex-center gap-10 px-8 py-1 rounded-xs bg-bg card-ring-strong
                transition-default ${visible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-5"} ${className}
            `}
        >
            {isSuccessed ? (
                <Check className={iconStyle()}></Check>
            ) : (
                <X className={iconStyle()}></X>
            )}
            <p className=" text-fg">{message}</p>
        </div>
    );
}
