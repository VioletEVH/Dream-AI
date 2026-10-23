"use client";
import Image from "next/image";
import Link from "next/link";
import { UserKey, ChevronRight, LogOut, SunMoon } from "lucide-react";

import { Modal } from "./Modal.jsx";
import { ThemeSwitch } from "./ThemeSwitch.jsx";

const ROW = `w-full h-12 flex items-center gap-3 px-4 rounded-xl
    text-[0.9375rem] text-left cursor-pointer transition-short
    hover:bg-surface-2 active:bg-surface-3`;

function SheetRow({ icon: Icon, label, onClick, href, onNavigate, tone }) {
    const body = (
        <>
            <Icon
                className={`w-[1.125rem] h-[1.125rem] shrink-0 ${
                    tone === "danger" ? "" : "text-fg-muted"
                }`}
            />
            <span className="flex-1 min-w-0 truncate">{label}</span>
            {href && (
                <ChevronRight className="w-4 h-4 shrink-0 text-fg-faint" />
            )}
        </>
    );

    const cls = `${ROW} ${tone === "danger" ? "text-danger hover:bg-danger-soft" : "text-fg"}`;

    if (href) {
        return (
            <Link href={href} onClick={onNavigate} className={cls}>
                {body}
            </Link>
        );
    }

    return (
        <button type="button" onClick={onClick} className={cls}>
            {body}
        </button>
    );
}

export function UserSheet({
    open,
    onClose,
    user,
    links = [],
    onLogout,
    onAvatarChange,
}) {
    return (
        <Modal
            open={open}
            onClose={onClose}
            placement="sheet"
            labelledBy="user-sheet-title"
            className="dialog-panel"
        >
            <div className="flex flex-col p-3 pb-6">
                {user ? (
                    <div className="flex items-center gap-3 px-2 py-3">
                        <label
                            htmlFor="avatar-upload-sheet"
                            className="relative block w-11 h-11 shrink-0 rounded-full overflow-hidden
                                       bg-surface-3 cursor-pointer
                                       shadow-[0_0_0_1px_var(--color-line)]"
                        >
                            {user.avatar ? (
                                <Image
                                    src={user.avatar}
                                    alt="用户头像"
                                    fill
                                    sizes="44px"
                                    className="object-cover"
                                />
                            ) : (
                                <span className="w-full h-full flex items-center justify-center">
                                    <UserKey className="w-5 h-5 text-fg-muted" />
                                </span>
                            )}
                            <input
                                id="avatar-upload-sheet"
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={onAvatarChange}
                                className="hidden"
                            />
                        </label>

                        <div className="flex flex-col min-w-0">
                            <p
                                id="user-sheet-title"
                                className="text-[0.9375rem] text-fg truncate"
                            >
                                {user.nickname}
                            </p>

                            <p className="text-[0.75rem] text-fg-subtle">
                                点击头像更换
                            </p>
                        </div>
                    </div>
                ) : (
                    <Link
                        href="/auth"
                        onClick={onClose}
                        className="flex items-center gap-3 px-2 py-3 rounded-xl
                                   cursor-pointer transition-short hover:bg-surface-2"
                    >
                        <span
                            className="w-11 h-11 shrink-0 rounded-full bg-surface-3
                                       flex items-center justify-center
                                       shadow-[0_0_0_1px_var(--color-line)]"
                        >
                            <UserKey className="w-5 h-5 text-fg-muted" />
                        </span>
                        <span className="flex flex-col min-w-0">
                            <span
                                id="user-sheet-title"
                                className="text-[0.9375rem] text-fg"
                            >
                                登录
                            </span>
                            <span className="text-[0.75rem] text-fg-subtle">
                                登录后可以保存对话记录
                            </span>
                        </span>
                        <ChevronRight className="ml-auto w-4 h-4 shrink-0 text-fg-faint" />
                    </Link>
                )}

                <div className="mt-1 flex flex-col">
                    {links.map((f) => (
                        <SheetRow
                            key={f.id}
                            icon={f.icon}
                            label={f.label}
                            href={f.href}
                            onNavigate={onClose}
                        />
                    ))}

                    <div
                        className={`${ROW} cursor-default hover:bg-transparent`}
                    >
                        <SunMoon className="w-[1.125rem] h-[1.125rem] shrink-0 text-fg-muted" />
                        <span className="flex-1 min-w-0 truncate">主题</span>
                        <ThemeSwitch compact />
                    </div>
                </div>

                {user && (
                    <div className="mt-2 flex flex-col">
                        <SheetRow
                            icon={LogOut}
                            label="退出登录"
                            tone="danger"
                            onClick={onLogout}
                        />
                    </div>
                )}
            </div>
        </Modal>
    );
}
