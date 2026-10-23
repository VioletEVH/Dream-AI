"use client";
import { useState } from "react";
import { Cannabis, Ellipsis } from "lucide-react";
import { WEB_NAME } from "../shared/index.js";
import { MobileInputFiled } from "./index.js";

export function MobileAuthLog({
    config,
    form = {},
    isLogin,
    onChanged = () => {},
    onToggle = () => {},
}) {
    const [isExpanded, setIsExpanded] = useState(false);
    const toggle = () => {
        setIsExpanded(!isExpanded);
        onToggle();
    };
    return (
        <div className="relative w-full h-full flex flex-col gap-8">
            {/* 商标 */}
            <div className="w-full flex-center flex-col gap-4 pt-20 text-fg">
                <Cannabis className="w-12 h-12"></Cannabis>
                <p className="text-xl">{WEB_NAME}</p>
            </div>
            {/* 输入操作区 */}
            <div className="w-full flex flex-col gap-10">
                <div className="w-full flex-center flex-col gap-4 px-[10%]">
                    {config.map(({ id, type, label, Icon }) => (
                        <div key={id} className="w-full">
                            <MobileInputFiled
                                id={id}
                                label={label}
                                type={type}
                                value={form[id]}
                                Icon={Icon}
                                onChanged={onChanged}
                            ></MobileInputFiled>
                        </div>
                    ))}
                </div>
                <div className="w-full group px-[12%]">
                    <button
                        type="submit"
                        className="w-full h-full outline-none border-none
                                  flex-center py-2 rounded-3xl bg-surface text-fg shadow-[0_0_0_1px_var(--color-line)]
                                  transition-short hover:bg-accent cursor-pointer active:bg-surface
                                  "
                    >
                        {isLogin ? "登录" : "注册"}
                    </button>
                </div>
                <div className="w-full pl-[12%]">
                    <div
                        className={`relative w-fit rounded-full grid bg-surface overflow-hidden
                            ${isExpanded ? "grid-cols-[auto_1fr]" : "grid-cols-[auto_0fr]"}`}
                    >
                        <div
                            onClick={() => setIsExpanded(!isExpanded)}
                            className="py-4 px-4 rounded-full transition-short active:bg-accent cursor-pointer "
                        >
                            <Ellipsis></Ellipsis>
                        </div>
                        <div
                            className={`flex rounded-full overflow-hidden
                                origin-left scale-x-50 opacity-0 transition-short
                                ${isExpanded ? "scale-x-100 pointer-events-auto opacity-100" : "scale-x-0 pointer-events-none opacity-0"}`}
                        >
                            <span
                                onClick={() => toggle()}
                                className="flex py-4 px-6 transition-short hover:bg-accent active:bg-accent rounded-full cursor-pointer whitespace-nowrap"
                            >
                                {isLogin ? "注册" : "登录"}
                            </span>
                            <span className="py-4 px-6 transition-short  hover:bg-accent active:bg-accent rounded-full cursor-pointer whitespace-nowrap">
                                找回密码
                            </span>
                        </div>
                    </div>
                </div>
            </div>
            {/* 其他登录方式 */}
            {isLogin && (
                <div className="absolute bottom-1/20 left-1/2 -translate-x-1/2">
                    <p className="text-fg-muted">其他登录方式</p>
                </div>
            )}
        </div>
    );
}
