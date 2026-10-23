"use client";
import { useState, useRef, useEffect, useMemo } from "react";
import { ArrowDown, UserRoundPen, NotebookPen } from "lucide-react";

import {
    InputArea,
    MessageBubble,
    MyLogo,
    DreamToast,
    ScrollTrack,
    ProviderIcon,
} from "../../components/index.js";
import {
    streamRequest,
    makeMsg,
    relativeTime,
    deleteGroupSession,
    copyContent,
    WEB_NAME,
    MODEL_INDEX,
} from "../../lib/index.js";
import { useChatContext } from "../../context/index.js";
import {
    CODES,
    ROLE,
    SESSION_STATUS,
    AGENT_NOTICE,
} from "../../shared/index.js";

export default function ChatPage() {
    const {
        sessions,
        setSessions,
        sessionsId,
        setSessionsId,
        setSessionsRecord,
        model,
        setOperationNotice,
        attachments,
        isAgented,
        stepData,
        setStepData,
    } = useChatContext();

    const abortRef = useRef(null);
    const mainRef = useRef(null);

    const [showScrollButton, setShowScrollButton] = useState(false);
    const [showAgentNotice, setShowAgentNotice] = useState({
        show: false,
        data: null,
    });
    const [follow, setFollow] = useState(true);
    const [inputValue, setInputValue] = useState("");
    const [request, setRequest] = useState({
        status: "idle", // 'idle','loading','error'
        message: "",
    });

    // 渲染许可
    const isEmpty = sessions.length === 0;

    // 只改这一轮 assistant 那一条 —— 三个函数共用同一个定位条件，
    // 抽出来防止将来只改其中一处
    const patchAiMsg = (groupId, patch) => {
        setSessions((prev) =>
            prev.map((p) =>
                p.role === ROLE.ASSISTANT && p.groupId === groupId
                    ? { ...p, ...patch }
                    : p,
            ),
        );
    };

    const setAiContent = (groupId, message) =>
        patchAiMsg(groupId, { content: message });

    // 流式更新函数
    const updaterDelta = (groupId, delta) => {
        if (delta && showAgentNotice.show) {
            setShowAgentNotice({ show: false });
            setStepData({});
        }
        setSessions((prev) =>
            prev.map((p) =>
                p.role === ROLE.ASSISTANT && p.groupId === groupId
                    ? { ...p, content: p.content + delta }
                    : p,
            ),
        );
    };

    // agent提示
    const acceptAgent = (event, isDangered) => {
        console.log(event, isDangered);
        if (isDangered) {
            setShowAgentNotice({
                show: true,
                isDangered: isDangered,
                message: AGENT_NOTICE[event.type],
            });
            setStepData({
                stepId: event.stepId,
                aiId: event.messageId,
                sessionId: event.sessionId,
                isAgentRun: event.isAgentRun,
            });
            return;
        }
        setShowAgentNotice({
            show: true,
            isDangered: false,
            message: AGENT_NOTICE[event.type],
        });
    };

    // 允许agent危险操作
    const permitAgent = async (isPermited) => {
        const groupId = sessions.find((s) => s.id === stepData.aiId)?.groupId;
        sendRequest({
            resume: {
                stepId: stepData.stepId,
                decision: isPermited ? "approve" : "reject",
            },
            request_id: crypto.randomUUID(),
            sessionId: sessionsId,
            aiId: stepData.aiId,
            groupId,
        });
        setShowAgentNotice({ show: isPermited, isDangered: false });
    };

    // 对话发送器
    const sendRequest = async (body) => {
        const { groupId } = body;
        setRequest({
            status: "loading",
            message: "正在请求,请等待片刻",
            groupId: groupId,
        });

        try {
            const controller = new AbortController();
            abortRef.current = controller;

            await streamRequest(body, {
                signal: controller.signal,
                onDelta: (delta) => updaterDelta(groupId, delta),
                onAgent: (event, isDangered = false) =>
                    acceptAgent(event, isDangered),
            });

            patchAiMsg(groupId, { status: SESSION_STATUS.SUCCESS });

            setRequest({ status: "idle", message: "请求成功", groupId: null });
        } catch (err) {
            //   err.message 是给用户看的友好文案，err.cause 里才是原始错误。
            console.error("[chat]", err.code, err.cause ?? err);

            // 用户主动点停止不是错误：不弹提示，也不要用错误文案
            // 覆盖掉已经生成的那部分内容。
            if (err.code === CODES.STREAM_ABORTED) {
                setRequest({ status: "idle", message: "", groupId: null });
                return;
            }
            setAiContent(groupId, err.message);

            setOperationNotice({
                visible: true,
                message: err.message,
                success: false,
            });
            setRequest({ status: "error", message: err.message });
        } finally {
            // 不管成功失败都要清掉，否则下次点"停止"会终止一个早已结束的请求
            abortRef.current = null;
        }
    };

    /* 创建新轮对话内容。
     *
     * ★ 新增第三个参数 attachmentList —— 这一轮要带的附件。
     *   它的形状必须是**后端 GET 回来的那一种**
     *       { id, kind, mime, name, size, hasText }
     *   而不是 useAttachments 里的 item（那个有 file / localId / progress）。
     *   转换在下面 handleSubmitNewSession 里做。
     *
     *   理由就是 contracts.js 顶部那个老 bug：
     *   前端造一种形状、后端给另一种形状，同一个 sessions 数组里混着两种，
     *   刷新页面前后渲染结果不一致，然后在某个分支上崩掉。
     *   **一个数组里只能有一种对象形状** —— 这条规矩在附件上同样成立。
     */
    const createNewGroupSession = (
        userContent,
        aiContent,
        attachmentList = [],
    ) => {
        const groupId = crypto.randomUUID();

        const userMsg = makeMsg(
            ROLE.USER,
            userContent,
            groupId,
            model.id,
            attachmentList,
        );
        // assistant 消息不会有附件，第五个参数留默认的空数组
        const aiMsg = makeMsg(ROLE.ASSISTANT, aiContent, groupId, model.id);

        const updateSessions = [...sessions, userMsg, aiMsg];

        const body = {
            sessionId: sessionsId,
            groupId: groupId,
            userContent: userContent,
            aiId: aiMsg.id,
            userId: userMsg.id,
            model: model?.id,
            request_id: crypto.randomUUID(),
            /* ★ 只发 id，不发文件。
             *   字节在用户【选中文件那一刻】就已经通过 /api/files 传完了，
             *   这里只是告诉后端"把那几个草稿附件绑到这条消息上"。
             *   这是"上传和发送分离"这个设计在前端的唯一体现 ——
             *   一行 map。 */
            attachmentIds: attachmentList.map((a) => a.id),
            isAgented: isAgented,
            resume: {
                stepId: null,
                decision: null,
            },
        };
        return { updateSessions, body };
    };

    // 发送新对话
    const handleSubmitNewSession = async () => {
        if (request.status === "loading") return;
        if (attachments.isUploading || attachments.hasError) return;

        const attachmentList = attachments.items
            .filter((it) => it.status === "done" && it.meta)
            .map((it) => it.meta);

        if (inputValue.trim() === "" && attachmentList.length === 0) return;

        const { body, updateSessions } = createNewGroupSession(
            inputValue.trim(),
            "",
            attachmentList,
        );
        setSessions(updateSessions);

        // 如果是新的对话记录
        if (!sessionsId) {
            const newSessionId = crypto.randomUUID();
            body.sessionId = newSessionId;
            setSessionsId(newSessionId);

            setSessionsRecord((prev) => [
                ...prev,
                {
                    id: body.sessionId,
                    title:
                        body.userContent
                            .trim()
                            .replace(/\s+/g, " ")
                            .slice(0, 30) || "新对话",
                },
            ]);
        }

        setInputValue("");
        /* ★ 用 consumeAll 而不是 clearAll —— 这个区别很重要。
         *
         *   clearAll   会去调 DELETE /api/files/:id 删服务端的文件
         *   consumeAll 只清前端列表
         *
         *   此刻这些附件**已经随请求发出去了**，后端会在它的事务里
         *   把它们绑定到这条消息上。再去删就会：
         *     ① 收到一堆 409（后端不允许删已发送的附件）
         *     ② 万一后端允许删，就变成"消息刚发出去附件就没了"
         *
         *   两种清空的语义不同，所以是两个函数，不是一个带 boolean 的函数。
         *   （完整理由在 useAttachments.jsx 的 consumeAll 上面。）
         */
        attachments.consumeAll();
        await sendRequest(body);
    };

    // 终止消息发送
    const handleAbortResponse = () => {
        abortRef.current?.abort();
    };

    // 删除消息
    const handleNoticeDelete = async (groupId) => {
        if (groupId === sessions?.at(-1)?.groupId) handleAbortResponse();

        const { success, message, data } = await deleteGroupSession(
            groupId,
            sessionsId,
        );
        if (!success) {
            // ★ 原来这里写的是 visible: false —— 删除失败时弹窗
            //   被显式关掉了，用户点了删除、什么也没发生、也没有任何提示。
            //   失败分支的 visible 必须是 true，这是个纯粹的笔误，
            //   但因为"失败"本来就少见，所以能一直藏着。
            setOperationNotice({
                visible: true,
                message: message,
                success: success,
            });
            return;
        }
        if (data?.recordDeleted) {
            setSessions([]);
            setSessionsRecord((prev) =>
                prev.filter((p) => p.id !== sessionsId),
            );
            return;
        }
        setSessions((prev) => {
            const index = prev.findIndex(
                (p) => p.groupId === groupId && p.role === ROLE.USER,
            );
            if (index === -1) return prev;
            // slice(0, index) = 保留这一轮【之前】的，和后端 seq >= ? 对齐
            return prev.slice(0, index);
        });

        setOperationNotice({
            visible: true,
            message: message,
            success: success,
        });
    };

    // 复制消息
    const handleNoticeCopy = async (content) => {
        await copyContent(content);
        setOperationNotice({
            visible: true,
            message: "复制成功",
            success: true,
        });
    };

    // 重说消息
    const handleRetryQuestion = async (groupId) => {
        handleAbortResponse();

        const userMessage = sessions.find(
            (s) => s.groupId === groupId && s.role === ROLE.USER,
        );
        const userContent = userMessage?.content;

        if (!userContent && !(userMessage?.attachments?.length > 0)) {
            setOperationNotice({
                visible: true,
                message: "找不到原始问题，无法重新生成",
                success: false,
            });
            return;
        }

        const {
            success: isDeleted,
            message: delMsg,
            data: delData,
        } = await deleteGroupSession(groupId, sessionsId, true, model.id);

        if (!isDeleted) {
            setOperationNotice({
                visible: true,
                message: delMsg,
                success: isDeleted,
            });
            return;
        }

        /* ★ 重新生成时附件必须跟着回来，这一段是整条链路里最绕的地方。
         *
         *   "重新生成"的实现是【删掉这一轮，再用同样的提问发一次】。
         *   而 attachment.message_id 上挂着 ON DELETE CASCADE ——
         *   消息一删，附件记录会被数据库一起带走。
         *   也就是说：如果什么都不做，用户点一次重新生成，他传的图就永久没了，
         *   新的这一轮模型看不到图，回答质量莫名变差，而他无从得知。
         *
         *   后端为此在 DELETE 的 retired 分支里做了特殊处理：
         *   先把附件从消息上【摘下来】（message_id 改回 NULL，变回草稿），
         *   再删消息，然后把这些 id 放在响应的 data.attachmentIds 里还给我们。
         *   我们拿它去重新绑定。
         *
         *   ★ 为什么不直接复用 userMessage.attachments 里的 id：
         *     那是前端内存里的旧数据。真实状态在后端 ——
         *     万一某个附件在服务端已经被清理掉了，用它去绑会得到 404。
         *     **凡是服务端告诉你了结果，就用服务端那份，不要用你本地猜的那份。**
         *     （所以这里优先用 delData，前端那份只作为兜底。）
         *
         *   mime/size 这些展示字段后端没回，只能从本地那条旧消息上拿 ——
         *   这是刻意的权衡：这些字段只影响展示，不影响正确性。
         */
        const returnedIds = new Set(
            Array.isArray(delData?.attachmentIds) ? delData.attachmentIds : [],
        );

        /* ★ 从**本地那条旧消息**里挑出后端确认还活着的那几个。
         *
         *   方向很重要：是"遍历本地已有的附件、留下后端认可的"，
         *   而不是"遍历后端返回的 id、去本地找"。
         *   后者在找不到时只能造一个假对象（kind 只能瞎猜成 "text"，
         *   于是一张图会被画成文件条）——而那个分支其实永远走不到，
         *   因为后端返回的 id 本来就来自这条消息的附件。
         *
         *   ★ 写出一个"永远走不到的兜底分支"是有害的：
         *     它不会报错，但你以后读代码会以为这里挡住了某种情况，
         *     从而不去想真正该担心的事。
         *     （上一版这里还跟了一句 .filter(Boolean)，而 map 的两个分支
         *       都返回真值对象 —— 那是一张彻底的安全网空头支票。）
         */
        const retryAttachments = (userMessage?.attachments ?? []).filter((a) =>
            returnedIds.has(a.id),
        );

        const { body, updateSessions } = createNewGroupSession(
            userContent,
            "",
            retryAttachments,
        );

        setSessions((prev) => {
            const index = prev.findIndex(
                (p) => p.groupId === groupId && p.role === ROLE.USER,
            );
            if (index === -1) return prev;
            return [
                ...prev.slice(0, index),
                updateSessions.at(-2),
                updateSessions.at(-1),
            ];
        });

        await sendRequest(body);
    };

    // 输入事件
    const handleInput = (value) => setInputValue(value);

    // 回车事件
    const handleEnterKey = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            /* ★ 这里原来是 `if (inputValue.trim() === "") return;`。
             *
             *   加了附件之后它变成了 bug：用户拖一张图、不打字、按回车 ——
             *   这一行直接 return，**什么都不发生，也没有任何提示**。
             *   点按钮可以，按回车不行，而两者在用户看来是同一个操作。
             *
             *   去掉这个守卫就行：该不该发的判断全部收口在
             *   handleSubmitNewSession 里（它既检查文字，也检查附件，
             *   还检查"是不是还在上传"）。
             *
             *   ★ 这正是那个函数里写的那条规律 ——
             *     **一个动作有两个入口（按钮 + 快捷键），
             *       校验要放在两条路汇合之后，不能各写一份。**
             *     我自己在加附件时就漏在了这里。所以这条规律的
             *     实操版本是：改了提交条件，就去 grep 一遍
             *     "还有谁会触发提交"。
             */
            // 控制输入法时的回车（中文选词时的回车不能当发送）
            if (e.nativeEvent.isComposing) return;
            e.preventDefault();
            handleSubmitNewSession();
        }
    };

    // 加载占位气泡
    const isLoadingBubbleShowed = ({ role, content, groupId }) => {
        return (
            role === ROLE.ASSISTANT &&
            request.status === "loading" &&
            !content &&
            request.groupId === groupId
        );
    };

    // ai回复的状态
    const isAbortedHintShowed = ({ role, groupId, status }) => {
        if (stepData?.isAgentRun) {
            return false;
        }
        return (
            role === ROLE.ASSISTANT &&
            status === SESSION_STATUS.ABORTED &&
            request.groupId !== groupId
        );
    };

    // 滚动函数
    const scrollToBottom = () => {
        mainRef.current?.scrollTo({
            top: mainRef.current.scrollHeight,
            behavior: "smooth",
        });
    };

    // ===== 副作用 =====
    useEffect(() => {
        if (!follow) return;
        const el = mainRef.current;
        if (!el) return;
        el.scrollTop = el.scrollHeight;
    }, [sessions, follow]);

    useEffect(() => {
        const el = mainRef.current;
        if (!el) return;
        el.scrollTop = el.scrollHeight;
    }, [sessionsId]);

    useEffect(() => {
        const el = mainRef.current;
        if (!el) return;
        const handleScroll = () => {
            const { scrollHeight, clientHeight, scrollTop } = el;
            const distance = scrollHeight - clientHeight - scrollTop;
            setShowScrollButton(distance > 200);
            setFollow(distance < 15);
        };
        el.addEventListener("scroll", handleScroll);
        return () => el.removeEventListener("scroll", handleScroll);
    }, []);

    return (
        <div className="w-full h-full flex bg-bg text-fg">
            {/* ---------- 对话列 ---------- */}
            <div className="relative flex-1 min-w-0 flex flex-col">
                <main
                    ref={mainRef}
                    className={`relative w-full px-8 overflow-y-auto scrollbar-hide
                        ${isEmpty ? "flex-none h-0" : "flex-1"}`}
                >
                    <div className="w-full max-w-3xl mx-auto flex flex-col gap-10 pt-14 pb-10">
                        {sessions.map((n) => (
                            <div
                                key={n.id}
                                className={`w-full flex flex-col gap-1.5
                                    ${n.role === ROLE.USER ? "items-end pl-[15%]" : "items-start"}`}
                            >
                                <div
                                    className={`flex items-center gap-2 text-xs text-fg-subtle
                                        ${n.role === ROLE.USER ? "pr-4" : "pl-0"}`}
                                >
                                    {n.role === ROLE.ASSISTANT ? (
                                        <>
                                            {/* n.model 存的是模型 id，反查才知道厂商。
                                             * 必须用 ?. ——「上次用的模型下架了」是正常状态，
                                             * MODEL_INDEX.get() 查不到就是 undefined，
                                             * 直接点 .provider 会让整条历史记录白屏。
                                             * 查不到时 ProviderIcon 自己落到灰圈占位。 */}
                                            <ProviderIcon
                                                providerId={
                                                    MODEL_INDEX.get(n.model)
                                                        ?.provider
                                                }
                                                providerName={
                                                    MODEL_INDEX.get(n.model)
                                                        ?.providerName
                                                }
                                                size={14}
                                            />
                                            <span>{n.model}</span>
                                        </>
                                    ) : (
                                        <>
                                            <UserRoundPen className="w-3.5 h-3.5" />
                                            <span>User</span>
                                        </>
                                    )}

                                    <time
                                        dateTime={n.createdAt}
                                        title={new Date(
                                            n.createdAt,
                                        ).toLocaleString("zh-CN")}
                                        className="ml-1"
                                    >
                                        {relativeTime(n.createdAt)}
                                    </time>
                                </div>

                                {isAbortedHintShowed(n) && (
                                    <p className="text-xs text-fg-faint italic">
                                        已中断生成
                                    </p>
                                )}

                                <div
                                    className={`max-w-full min-w-0 ${
                                        n.role === ROLE.USER
                                            ? "w-fit"
                                            : "w-full"
                                    }`}
                                >
                                    <MessageBubble
                                        content={n.content}
                                        isLoadingBubbleShowed={isLoadingBubbleShowed(
                                            n,
                                        )}
                                        groupId={n.groupId}
                                        role={n.role}
                                        attachments={n.attachments ?? []}
                                        onCopy={() =>
                                            handleNoticeCopy(n.content)
                                        }
                                        onDelete={() =>
                                            handleNoticeDelete(n.groupId)
                                        }
                                        onRetry={() =>
                                            handleRetryQuestion(n.groupId)
                                        }
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </main>
                {/* 进度条 */}
                {sessionsId && <ScrollTrack containerRef={mainRef} />}

                <div
                    className={`w-full flex-center lg:flex flex-col lg:items-center px-6 pb-2
                        transition-default
                        ${
                            isEmpty
                                ? "flex-1 justify-center gap-10"
                                : "flex-none justify-end gap-0"
                        }`}
                >
                    <div
                        className={`flex items-center gap-4 text-2xl select-none
                            transition-default overflow-hidden
                            ${
                                isEmpty
                                    ? "opacity-100 scale-100 max-h-24"
                                    : "opacity-0 scale-90 max-h-0 pointer-events-none"
                            }`}
                    >
                        <MyLogo></MyLogo>
                        <h1>{WEB_NAME}</h1>
                    </div>

                    <div className="relative w-full max-w-3xl flex flex-col gap-4">
                        <div className="absolute bottom-[130%] left-0 w-full text-sm lg:text-md">
                            <DreamToast
                                visible={showAgentNotice.show}
                                message={showAgentNotice.message}
                                isPermited={showAgentNotice.isDangered}
                                onPermited={() => permitAgent(true)}
                                onAborted={() => permitAgent(false)}
                            ></DreamToast>
                        </div>

                        <InputArea
                            inputValue={inputValue}
                            isLoading={request.status === "loading"}
                            onAbort={handleAbortResponse}
                            onEnter={handleEnterKey}
                            onInput={handleInput}
                            onSubmit={handleSubmitNewSession}
                        />
                    </div>
                </div>

                {showScrollButton && !isEmpty && (
                    <button
                        type="button"
                        onClick={scrollToBottom}
                        aria-label="回到最新消息"
                        className="absolute bottom-48 right-6 p-2 rounded-full
                                   bg-surface card-ring cursor-pointer transition-short
                                   hover:bg-surface-3 hover:text-accent-hover"
                    >
                        <ArrowDown className="w-5 h-5" />
                    </button>
                )}
            </div>

            {/* ---------- 右侧栏 ---------- */}

            <ChatAside sessions={sessions} sessionsId={sessionsId} />
        </div>
    );
}

/**
 * ============================================================================
 * 右侧栏：会话概览 + 备忘录
 * ============================================================================
 */
function ChatAside({ sessions, sessionsId }) {
    const overview = useMemo(() => {
        const groups = new Set(sessions.map((s) => s.groupId));
        const models = [
            ...new Set(
                sessions
                    .filter((s) => s.role === ROLE.ASSISTANT)
                    .map((s) => s.model)
                    .filter(Boolean),
            ),
        ];
        return {
            rounds: groups.size,
            models,
            startedAt: sessions[0]?.createdAt ?? null,
        };
    }, [sessions]);

    return (
        <aside className="hidden xl:flex w-72 shrink-0 h-full flex-col gap-4 px-4 pt-14 pb-3">
            {/* ---- 会话概览 ---- */}
            <div className="flex flex-col gap-3 p-4 rounded-2xl bg-surface card-ring">
                <p className="text-xs text-fg-subtle">本次会话</p>

                <div className="flex items-baseline gap-2">
                    <span className="text-2xl tabular-nums">
                        {overview.rounds}
                    </span>
                    <span className="text-xs text-fg-muted">轮对话</span>
                </div>

                {overview.startedAt && (
                    <p className="text-xs text-fg-subtle">
                        开始于 {relativeTime(overview.startedAt)}
                    </p>
                )}

                {overview.models.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                        {overview.models.map((m) => (
                            <span
                                key={m}
                                className="px-2 py-0.5 rounded-md text-[11px]
                                           bg-surface-2 text-model"
                            >
                                {m}
                            </span>
                        ))}
                    </div>
                )}
            </div>

            {/* ---- 备忘录 ---- */}
            <SessionNote sessionsId={sessionsId} />
        </aside>
    );
}

function SessionNote({ sessionsId }) {
    const storageKey = `ai-agent:note:${sessionsId ?? "draft"}`;

    const [note, setNote] = useState("");

    useEffect(() => {
        try {
            setNote(window.localStorage.getItem(storageKey) ?? "");
        } catch {
            setNote("");
        }
    }, [storageKey]);
    useEffect(() => {
        const timer = setTimeout(() => {
            try {
                window.localStorage.setItem(storageKey, note);
            } catch {}
        }, 300);
        return () => clearTimeout(timer);
    }, [note, storageKey]);

    return (
        <div className="flex-1 min-h-0 flex flex-col gap-2 p-4 rounded-2xl bg-surface card-ring">
            <div className="flex items-center gap-2 text-xs text-fg-subtle">
                <NotebookPen className="w-3.5 h-3.5" />
                <span>备忘录</span>
            </div>

            <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="随手记点什么…（仅保存在本机）"
                className="flex-1 w-full min-h-0 resize-none bg-transparent
                           text-sm text-fg placeholder:text-fg-faint
                           outline-none scrollbar-hide"
            />
        </div>
    );
}
