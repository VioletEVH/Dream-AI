"use client";
// 导入lucide图标库

import {
    Trash2,
    UserKey,
    LogOut,
    Menu,
    Ellipsis,
    Check,
    X,
} from "lucide-react";

// 导入next优化图片组件
import Image from "next/image";

// 导入路由
import { useRouter, usePathname } from "next/navigation";

// 导入自定义组件
import {
    SidebarRow,
    PrimaryTaost,
    ThemeSwitch,
    MyLogo,
    ProviderSelect,
    ConfirmDialog,
    UserSheet,
} from "../components/index.js";

// 导入react-hook
import { useRef, useState } from "react";

// 自定义 hook
import { useAsyncApi, useDismiss } from "../hooks/index.js";

// 导入工具模块
import {
    newTalkAndRecord,
    funcConfig,
    SIDEBAR_KIND,
    copyContent,
    userNavConfig,
    WEB_NAME,
    PROVIDERS,
} from "../lib/index.js";

// 导入Context
import { useChatContext } from "../context/index.js";

// 导入lib工具
import {
    updateSessionsRecordTime,
    deleteSessionsRecord,
    getSessions,
    logout,
} from "../lib/index.js";

// 导入CSS文件

// 导入路由
import Link from "next/link.js";
import { Auth } from "./auth.jsx";
import { SecondaryToast } from "./SecondaryToast.jsx";
import { uploadUserAvatar } from "../lib/storage.js";

// ========== 组件出口 ==========
export function MainLayoutShell({ children, user }) {
    // ========== 创建路由 ==========
    const router = useRouter();

    // ========== 获取Context ==========

    // 对话记录_state + 当前对话id_state
    const {
        // 当前全部的对话
        sessions,
        setSessions,

        // 对话记录
        sessionsRecord,
        setSessionsRecord,

        // 当前对话id
        sessionsId,
        setSessionsId,

        // 操作结果
        operationNotice,
        setOperationNotice,
        handleOperationNoticeRevoke,

        // 厂商切换

        providerId,
        switchProvider,
        lastModelByProvider,
        model,
    } = useChatContext();

    // 用户认证hook
    const {
        execute: executeLogout,
        cancelExecute: cancelExecuteLogout,
        retry: retryLogout,
        reqStatus: logoutStatus,
    } = useAsyncApi();

    // 删除对话记录hook
    const {
        execute: executeDeleteRecord,
        cancelExecute: cancelExecuteDeleteRecord,
        reqStatus: deleteRecordStatus,
    } = useAsyncApi();

    const [isProfileExpanded, setIsProfileExpanded] = useState(false);

    // 移动端账户 sheet
    const [userSheetOpen, setUserSheetOpen] = useState(false);

    // 弹窗管理
    const [deleteRecordConfirm, setDeleteRecordConfirm] = useState({
        id: null,
        show: false,
        alert: "Alert",
        message: "",
    });
    const [logoutConfirm, setLogoutConfirm] = useState({
        show: false,
        alert: "Alert",
        message: "",
    });

    const [mobileAsideExpand, setMobileAsideExpanded] = useState(false);

    // 功能高亮：从 URL 派生，不存 state（原因见下面删掉 handleLinkStyle 处的说明）
    const pathname = usePathname();

    /* 退出账户 —— 只负责"打开确认弹层"，不发请求。
     *
     * ★ 原来这个函数在弹出"确认要退出当前账户吗"的**同一次调用里**就
     *   `await executeLogout(...)` 了，而弹层的 onConfirm 只是把自己关掉。
     *   也就是说用户读到"确认吗"的时候已经退登完成了 —— 确认是假的。
     *   危险操作的确认必须是**真的闸门**：打开弹层和执行动作要分成两步，
     *   由用户的那一次点击把它们连起来。 */
    const handleLogout = () => setLogoutConfirm({ show: true });

    /* 真正执行退出。由 ConfirmDialog 的 onConfirm 触发。 */
    const handleLogoutConfirmed = async () => {
        const { success } = await executeLogout({
            task: (signal) => logout(signal),
        });
        /* ★ 成功后的收尾不放在这里 —— 放在弹层关闭时（见 onClose）。
           否则"点完成"和"自动关闭"两条路径要各写一遍清理逻辑。 */
        if (!success) return;
        setSessions([]);
        setSessionsRecord([]);
    };

    // 上传头像
    const handleUploadUserAvatar = async (e) => {
        const { success, message, data } = await uploadUserAvatar(
            e.target.files[0],
        );
        setOperationNotice({
            visible: true,
            message: message,
            success: success,
        });
        if (success) {
            router.refresh();
        }
    };

    // 打开账户选项
    const handleExpandProfile = () => setIsProfileExpanded((v) => !v);

    const profileRef = useDismiss(isProfileExpanded, () =>
        setIsProfileExpanded(false),
    );

    // ========== 对话功能 ==========
    // 集合功能：新对话与历史记录
    const handleSidebarClick = (prop) => {
        const config = {
            plus: handleCreateNewTalk,
        };
        config[prop.id]?.();
    };

    // 创建新对话
    const handleCreateNewTalk = () => {
        // 防止重复渲染
        if (!sessionsId) return;

        // 清空当前对话id
        setSessionsId(null);

        // 清空当前对话
        setSessions([]);
    };

    const menuButtonRef = useRef(null);
    const mobileAsideRef = useDismiss(
        mobileAsideExpand,
        () => setMobileAsideExpanded(false),
        [menuButtonRef],
    );
    const handleExpandAside = () => setMobileAsideExpanded((v) => !v);

    // 侧边栏切换对话
    const handleClickSidebarTalk = async (id) => {
        // 条件判定
        if (id === sessionsId) return;

        // 请求数据库获取目标对话内容
        const { success, data } = await getSessions(id);
        if (!success) return;

        // 更新到数据库
        updateSessionsRecordTime(id);

        // 重渲染
        setSessions(data);

        // 设置为目标对话的id
        // 重渲染目标对话
        setSessionsId(id);
    };

    // 确认删除弹窗
    const handleConfirmDelete = (e, id) => {
        e.stopPropagation();
        e.preventDefault();

        // 打开确认弹窗
        setDeleteRecordConfirm({
            id: id,
            show: true,
            alert: "Alert",
            message: "删除后对话信息将无法恢复",
        });
    };

    // 删除侧边栏记录
    const handleDeleteSidebarTalk = async () => {
        const targetId = deleteRecordConfirm.id;
        console.info(targetId);
        if (!targetId) return;

        const { success, message } = await executeDeleteRecord({
            task: (signal) =>
                deleteSessionsRecord({
                    sessionId: targetId,
                    signal,
                }),
        });

        // 删除结果弹窗
        setDeleteRecordConfirm({
            id: null,
            show: true,
            alert: success ? <Check></Check> : <X></X>,
            message: message,
        });
        if (!success) return;

        setSessionsRecord((prev) => prev.filter((p) => p.id !== targetId));

        if (targetId === sessionsId) {
            setSessionsId(null);
            setSessions([]);
        }
    };

    // 取消删除，关闭弹窗
    const handleCancelDeleteSidebarTalk = () => {
        setDeleteRecordConfirm({
            id: null,
            show: false,
            alert: "",
            message: "",
        });
    };

    return (
        <div
            className="relative z-20 w-full h-dvh pt-14 lg:pt-0
                grid grid-cols-1 grid-rows-1 [grid-template-areas:'main']
                lg:grid-cols-[16rem_1fr] lg:grid-rows-1 lg:[grid-template-areas:'left_main']
    "
        >
            <div className="fixed top-0 left-0 w-full h-14 pl-16 lg:pl-64 z-18 ">
                {/* 汉堡菜单 */}
                <div
                    ref={menuButtonRef}
                    className="fixed left-8 top-2 block lg:hidden z-18 "
                >
                    <button
                        type="button"
                        onClick={handleExpandAside}
                        aria-expanded={mobileAsideExpand}
                        aria-haspopup="menu"
                        className="group px-3 py-1.5 rounded-xl  text-fg-subtle hover:bg-surface-3 hover:text-fg transition-short cursor-pointer"
                    >
                        <Menu className="w-7 h-7"></Menu>
                    </button>
                </div>

                {/* 遮罩 */}
                <div
                    className="absolute inset-x-0 top-0 h-20 bg-bg pointer-events-none
                               mask-[linear-gradient(to_bottom,#000_0%,#000_58%,transparent_100%)]"
                />
                {/* 模型厂商与个人状态 */}
                <div
                    className=" w-full h-full
                                flex justify-end items-center gap-2
                                pr-4 lg:pr-8 z-18 "
                >
                    <ProviderSelect
                        providers={PROVIDERS}
                        value={providerId}
                        onChange={switchProvider}
                        currentModel={model}
                        lastModelByProvider={lastModelByProvider}
                    />

                    {/* 账户块 */}
                    {user ? (
                        <div className="hidden lg:flex h-full gap-4 items-center text-fg z-18">
                            {/* 头像 */}
                            <label
                                htmlFor="avatar-upload"
                                className=" relative block w-8 h-8
                                            rounded-full bg-surface-3 shadow-[0_0_0_1px_var(--color-surface-2)]
                                            cursor-pointer overflow-hidden
                                            transition-short hover:scale-150"
                            >
                                {user?.avatar ? (
                                    <Image
                                        src={user.avatar}
                                        alt="用户头像"
                                        fill
                                        className="object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                        <UserKey className="w-4 h-4" />
                                    </div>
                                )}
                                <input
                                    id="avatar-upload"
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    onChange={handleUploadUserAvatar}
                                    className="hidden"
                                />
                            </label>
                            {/* 用户名 */}
                            <div
                                ref={profileRef}
                                className="relative flex-center h-full z-18"
                            >
                                <button
                                    type="button"
                                    onClick={handleExpandProfile}
                                    aria-expanded={isProfileExpanded}
                                    aria-haspopup="menu"
                                    className="transition-short hover:scale-110 cursor-pointer hover:text-danger"
                                >
                                    {user?.nickname}
                                </button>
                                <div
                                    role="menu"
                                    className={`absolute top-[90%] left-1/2 -translate-x-1/2
                                                w-fit z-18 shadow-[0_0_0_1px_var(--color-line)]
                                                rounded-bl-lg rounded-lg bg-surface overflow-hidden
                                                transition-short duration-100 ease-linear origin-top
                                                ${
                                                    isProfileExpanded
                                                        ? "translate-y-0 opacity-100 pointer-events-auto"
                                                        : "-translate-y-4  opacity-0  pointer-events-none"
                                                }`}
                                >
                                    {userNavConfig.map(
                                        ({ label, icon: Icon }) => (
                                            <div
                                                key={label}
                                                className="flex-center gap-4 pl-4 pr-8 py-2 cursor-pointer
                                                             hover:bg-accent "
                                            >
                                                <Icon className="scale-80"></Icon>
                                                <p className="whitespace-nowrap">
                                                    {label}
                                                </p>
                                            </div>
                                        ),
                                    )}
                                </div>
                            </div>
                            {/* 退出登录图标 */}
                            <div
                                className="auth-hover transition-short z-18"
                                onClick={handleLogout}
                            >
                                <LogOut></LogOut>
                            </div>
                        </div>
                    ) : (
                        <div
                            onClick={() => router.replace("/auth")}
                            className="hidden lg:flex gap-4 auth-hover transition-short z-18"
                        >
                            <UserKey></UserKey>
                            <span className="pointer-events-none">登录</span>
                        </div>
                    )}
                </div>
            </div>

            {/* 退出登录确认弹层
                ★ title 固定不变，只有 message 跟着 status 走。
                  原来 title 吃的是 logoutConfirm.alert，而那个字段会被写成
                  "support" / <Check/> / <X/> —— 标题一变用户会以为换了个弹窗，
                  "同一个弹层的四帧"这个设计就白做了。 */}
            <ConfirmDialog
                open={logoutConfirm.show}
                status={logoutStatus.status}
                title="退出登录"
                message={
                    logoutStatus.status === "idle"
                        ? "退出后需要重新登录才能继续对话。"
                        : (logoutStatus.error ??
                          logoutStatus.successMessage ??
                          "正在退出...")
                }
                confirmText="退出"
                tone="danger"
                placement="center"
                canRetry={logoutStatus.canRetry}
                onConfirm={handleLogoutConfirmed}
                onRetry={retryLogout}
                onAbort={cancelExecuteLogout}
                onClose={() => {
                    setLogoutConfirm({ show: false });
                    /* 退登成功后才刷新 —— router.refresh() 会让服务端重新
                       判定登录态并把用户送回 /auth。失败时不刷新，
                       否则用户会莫名其妙被跳走。 */
                    if (logoutStatus.status === "success") router.refresh();
                }}
            ></ConfirmDialog>

            {/* 退出登录弹窗 */}
            <ConfirmDialog
                open={deleteRecordConfirm.show}
                status={deleteRecordStatus.status}
                title={deleteRecordConfirm.alert}
                message={deleteRecordConfirm.message}
                tone="danger"
                placement="center"
                onConfirm={() => handleDeleteSidebarTalk()}
                onClose={() => handleCancelDeleteSidebarTalk()}
            ></ConfirmDialog>

            {/* 左侧侧边栏 */}
            <aside
                ref={mobileAsideRef}
                className={`w-64 lg:h-dvh bg-bg  transition-short origin-left  [grid-area:left]
                           absolute top-[5%] bottom-0 left-0 lg:static  z-17 lg:z-19
                           opacity-100 lg:scale-x-100  lg:pointer-events-auto
                            ${mobileAsideExpand ? "scale-x-100 opacity-100 pointer-events-auto" : "scale-x-0 opacity-0  pointer-events-none"} `}
            >
                <div className="w-full h-full border-r-surface-3 border-r-2 ">
                    <div className="w-full h-full flex flex-col px-4 py-2 gap-4">
                        {/* 商标 */}
                        <div className="hidden lg:flex-center gap-4">
                            <div className="pt-2">
                                <MyLogo></MyLogo>
                            </div>
                            <h1 className="text-center text-2xl pt-4">
                                {WEB_NAME}
                            </h1>
                        </div>

                        {/* 会话控制 */}
                        <div className="w-full flex flex-col gap-2 pt-6 ">
                            {newTalkAndRecord.map((prop) => (
                                <div
                                    key={prop.id}
                                    className="w-full"
                                    onClick={() => handleSidebarClick(prop)}
                                >
                                    <Link
                                        href={`${prop.href}`}
                                        prefetch={false}
                                    >
                                        <SidebarRow
                                            icon={prop.icon}
                                            text={prop.label}
                                        ></SidebarRow>
                                    </Link>
                                </div>
                            ))}
                        </div>

                        {/* 历史对话 */}
                        <div className="w-full flex-1 min-h-0 mt-4">
                            <p className="pl-6 text-fg-subtle">对话记录</p>
                            <div className="max-h-80 lg:max-h-60 flex flex-col py-4 gap-2 overflow-y-scroll scrollbar-hide overflow-hidden">
                                {sessionsRecord.map((t) => (
                                    <Link key={t.id} href="/chat">
                                        <div
                                            className="relative "
                                            onClick={() =>
                                                handleClickSidebarTalk(t.id)
                                            }
                                        >
                                            <SidebarRow
                                                text={t.title}
                                                isSelected={t.id === sessionsId}
                                                classCustome={"pr-8 rounded-xl"}
                                            ></SidebarRow>
                                            <Trash2
                                                onClick={(e) =>
                                                    handleConfirmDelete(e, t.id)
                                                }
                                                className="absolute top-1/2 right-1/20 -translate-y-1/2 scale-75 cursor-pointer
                             transition-all duration-100 ease-linear hover:scale-110 hover:text-danger"
                                            ></Trash2>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        </div>

                        {/* 功能区域 */}
                        <div className="gap-6 w-full flex flex-col lg:gap-2">
                            {user ? (
                                <div className="flex lg:hidden h-full justify-between items-center text-fg z-18">
                                    {/* 头像 */}
                                    <label
                                        htmlFor="avatar-upload"
                                        className=" relative block w-8 h-8
                                            rounded-full bg-surface-3 shadow-[0_0_0_1px_var(--color-surface-2)]
                                            cursor-pointer overflow-hidden
                                            transition-short hover:scale-150"
                                    >
                                        {user?.avatar ? (
                                            <Image
                                                src={user.avatar}
                                                alt="用户头像"
                                                fill
                                                className="object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center">
                                                <UserKey className="w-4 h-4" />
                                            </div>
                                        )}
                                        <input
                                            id="avatar-upload"
                                            type="file"
                                            accept="image/png,image/jpeg,image/webp"
                                            onChange={handleUploadUserAvatar}
                                            className="hidden"
                                        />
                                    </label>
                                    {/* 用户名
                                        ★ 原来这里也挂了 ref={profileRef}，而桌面端
                                          那块（上面）挂的是同一个 ref。
                                          **一个 ref 对象只能指向一个节点** ——
                                          两处都渲染时后挂的覆盖先挂的，于是桌面端
                                          那个浮层的 useDismiss 拿到的是移动端这个节点，
                                          点浮层内部会被判成"点了外面"→ 浮层在 click
                                          派发前就关掉（useDismiss 顶部注释里的那个形状）。
                                        ★ 现在移动端走 sheet，不需要 dismiss，ref 撤掉，
                                          点名字和点 Ellipsis 一样打开 sheet。 */}
                                    <button
                                        type="button"
                                        onClick={() => setUserSheetOpen(true)}
                                        className="flex-center h-full z-18 transition-short cursor-pointer hover:text-fg-muted"
                                    >
                                        {user?.nickname}
                                    </button>
                                    {/* 更多 —— 打开底部 sheet
                                        ★ 原来这里是 onClick={handleLogout}：
                                          点一下直接退登，没有确认也没有别的入口。
                                        ★ 改成 <button>：原来是 div，键盘和读屏都够不到。 */}
                                    <button
                                        type="button"
                                        onClick={() => setUserSheetOpen(true)}
                                        aria-expanded={userSheetOpen}
                                        aria-haspopup="menu"
                                        aria-label="账户与功能菜单"
                                        className="auth-hover rounded-full transition-short z-18 scale-80"
                                    >
                                        <Ellipsis />
                                    </button>
                                </div>
                            ) : (
                                <div
                                    onClick={() => router.replace("/auth")}
                                    className="flex lg:hidden gap-4 auth-hover transition-short"
                                >
                                    <UserKey></UserKey>
                                    <span className="pointer-events-none">
                                        登录
                                    </span>
                                </div>
                            )}

                            {/* ★ 这里原来写的是 funcSConfig（多一个 S），而 import
                                  进来的名字是 funcConfig —— 未定义的标识符，
                                  渲染到这一行就 ReferenceError，整个 shell 白屏。
                                  本项目 eslint 没开 no-undef，所以它一路静默到运行时。 */}
                            {funcConfig.map((f) => {
                                if (f.kind === SIDEBAR_KIND.LINK) {
                                    return (
                                        <Link
                                            key={f.id}
                                            href={f.href}
                                            className="lg:block hidden"
                                        >
                                            <SidebarRow
                                                icon={f.icon}
                                                text={f.label}
                                                // 从 URL 派生高亮，不是 state
                                                isSelected={pathname === f.href}
                                            />
                                        </Link>
                                    );
                                }

                                if (f.id === "toggle-theme") {
                                    return (
                                        <ThemeSwitch
                                            key={f.id}
                                            className="w-full"
                                        />
                                    );
                                }

                                return (
                                    <div
                                        key={f.id}
                                        title="还在开发中"
                                        className="lg:block hidden"
                                    >
                                        <SidebarRow
                                            icon={f.icon}
                                            text={f.label}
                                            isDisabled
                                        />
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </aside>

            <main className="flex-1 min-w-0  [grid-area:main] bg-bg overflow-y-scroll scrollbar-hide z-15">
                {children}
            </main>

            {/* 移动端账户 / 功能 sheet
                ★ 放在这里（aside 外面）而不是 aside 里面：它靠 createPortal
                  挂到 body，挂在哪一层都一样生效 —— 但写在抽屉内部会让人
                  以为它受抽屉的 scale-x-0 影响。放外面是为了读代码时不误解。
                ★ links 只喂 LINK 那一类：funcConfig 里还有 SOON（开发中）和
                  ACTION（主题，sheet 自己嵌了真控件），都不该变成跳转行。 */}
            <UserSheet
                open={userSheetOpen}
                onClose={() => setUserSheetOpen(false)}
                user={user}
                links={funcConfig.filter(
                    (f) => f.kind === SIDEBAR_KIND.LINK && f.href,
                )}
                onAvatarChange={handleUploadUserAvatar}
                onLogout={() => {
                    /* 先收起 sheet 再开确认弹层 —— 两个 Modal 同时开着时
                       滚动锁和 Esc 栈都要多绕一层，而这里没必要叠加。
                       （Modal 支持嵌套，只是这个场景不需要。） */
                    setUserSheetOpen(false);
                    setLogoutConfirm({ show: true });
                }}
            />
        </div>
    );
}
