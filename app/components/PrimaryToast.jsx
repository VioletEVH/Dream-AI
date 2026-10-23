"use client";
import { useState } from "react";
import { X, BellCheck } from "lucide-react";
export function PrimaryTaost({ visible, message, onSured, onAborted }) {
    return (
        visible && (
            <div className="absolute w-1/4 h-1/5 top-1/2 left-1/2 -translate-1/2 z-19">
                <div className="relative w-full h-full flex justify-center items-center shadow-[0_0_1px_1.5px_var(--color-line-strong)] bg-bg rounded-lg">
                    <BellCheck className="absolute top-1/20 left-1/70 w-4 h-4 text-fg-subtle"></BellCheck>
                    <p className="w-[70%] flex justify-center items-start text-[16px] text-fg-muted leading-8 tracking-wide">
                        {message}
                    </p>
                    <div
                        onClick={onSured}
                        className="absolute bottom-1/20 right-1/20 px-4 py-1 rounded-md bg-accent text-on-accent cursor-pointer
               transition-all duration-100 ease-linear hover:scale-110 hover:bg-success hover:text-on-accent active:scale-95"
                    >
                        Yes
                    </div>
                    <div
                        onClick={onAborted}
                        className="absolute top-1/80 right-1/90 px-4 py-2 rounded-md cursor-pointer text-fg
                          transition-all duration-100 ease-linear hover:bg-danger  active:scale-85"
                    >
                        <X></X>
                    </div>
                </div>
            </div>
        )
    );
}
