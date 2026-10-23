"use client";
import { useEffect } from "react";

export function ServiceWorkerRegister() {
    useEffect(() => {
        // 浏览器不支持
        if (!("serviceWorker" in navigator)) return;

        if (process.env.NODE_ENV !== "production") {
            navigator.serviceWorker.getRegistrations().then((regs) => {
                regs.forEach((r) => r.unregister());
            });
            if (window.caches) {
                caches.keys().then((ks) => ks.forEach((k) => caches.delete(k)));
            }
            return;
        }

        const register = () => {
            navigator.serviceWorker
                .register("/sw.js", { scope: "/" })
                .then((reg) => {
                    reg.update?.();

                    let refreshed = false;
                    navigator.serviceWorker.addEventListener(
                        "controllerchange",
                        () => {
                            if (refreshed) return;
                            refreshed = true;
                            window.location.reload();
                        },
                    );
                })
                .catch((err) => {
                    console.warn("[sw] 注册失败：", err);
                });
        };

        if (document.readyState === "complete") {
            register();
        } else {
            window.addEventListener("load", register, { once: true });
            return () => window.removeEventListener("load", register);
        }
    }, []);

    return null;
}
