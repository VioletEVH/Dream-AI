"use client";
import { useState, useRef, useContext, createContext, useEffect } from "react";
import {
    MODEL_INDEX,
    PROVIDERS,
    readModelPreference,
    writeModelPreference,
} from "../lib/index.js";
import { initialSessions } from "../lib/storage.js";
import { useAttachments } from "../hooks/index.js";

// 创建频道
const ChatContext = createContext();

// 返回包裹标签
export function ChatProvider({ children }) {
    // 全部对话
    const [sessions, setSessions] = useState([]);

    // 当前会话id
    const [sessionsId, setSessionsId] = useState(null);

    // 对话记录
    const [sessionsRecord, setSessionsRecord] = useState([]);

    const [model, setModel] = useState(null);

    // 操作结果提示
    const [operationNotice, setOperationNotice] = useState({
        visible: false,
        message: "",
        success: null,
    });

    // agent模式
    const [isAgented, setIsAgented] = useState(0);

    // 思考等级
    const [thinkLevel, setThinkLevel] = useState(2);

    // 联网搜素
    const [permitNetWork, setPermitNetWork] = useState(true);

    // 待确认的agent步骤
    const [stepData, setStepData] = useState(null);

    // 用户信息
    const [currentUser, setCurrentUser] = useState(null);

    // 表单状态

    const [lastModelByProvider, setLastModelByProvider] = useState({});

    const providerId = model?.provider ?? null;

    const applyModelChange = (nextModel, extraMemory) => {
        if (!nextModel) return;

        const nextMap = { ...lastModelByProvider, ...extraMemory };
        if (nextModel.provider && nextModel.id) {
            nextMap[nextModel.provider] = nextModel.id;
        }

        setLastModelByProvider(nextMap);
        setModel(nextModel);
        writeModelPreference({ modelId: nextModel.id, byProvider: nextMap });
    };

    const switchProvider = (nextProviderId) => {
        if (!nextProviderId || nextProviderId === providerId) return;

        const provider = PROVIDERS.find((p) => p.id === nextProviderId);

        if (!provider?.models?.length) return;

        const remembered = MODEL_INDEX.get(lastModelByProvider[nextProviderId]);
        const fallback = MODEL_INDEX.get(provider.models[0].id);
        const next = remembered ?? fallback ?? null;
        if (!next) return;

        applyModelChange(
            next,
            model?.provider && model?.id
                ? { [model.provider]: model.id }
                : null,
        );
    };

    const selectModel = (next) => applyModelChange(next);

    useEffect(() => {
        const saved = readModelPreference();

        const fallbackId = PROVIDERS.find((p) => p.id === "zhipu")?.models?.[0]
            ?.id;

        // readModelPreference 已经把失效的 id 过滤成 null 了，这里只管兜底
        const resolved =
            MODEL_INDEX.get(saved?.modelId) ??
            MODEL_INDEX.get(fallbackId) ??
            null;

        /* eslint-disable react-hooks/set-state-in-effect -- 理由见这个 effect 上方 */
        if (saved?.byProvider) setLastModelByProvider(saved.byProvider);

        /* ★ 这里用裸的 setModel，不用 selectModel／applyModelChange ——
         *   恢复不是"用户的选择"，不该再写一次 localStorage。 */
        setModel(resolved);
        /* eslint-enable react-hooks/set-state-in-effect */
    }, []);

    const attachments = useAttachments({ onNotice: setOperationNotice });

    // 卸载结果弹窗
    const handleOperationNoticeRevoke = () => {
        setOperationNotice((prev) => ({
            visible: false,
            message: prev.message,
            success: prev.success,
        }));
    };

    const value = {
        // 当前全部的对话
        sessions,
        setSessions,

        // 当前对话id
        sessionsId,
        setSessionsId,

        // 对话记录
        sessionsRecord,
        setSessionsRecord,

        // 当前模型
        model,

        setModel: selectModel,

        // 当前厂商 id + 切换厂商

        providerId,
        switchProvider,
        lastModelByProvider,

        // 待发送附件 */
        attachments,

        // 操作结果
        operationNotice,
        setOperationNotice,
        handleOperationNoticeRevoke,

        // agent模式
        isAgented,
        setIsAgented,

        // 思考等级
        thinkLevel,
        setThinkLevel,

        // 联网搜索
        permitNetWork,
        setPermitNetWork,

        stepData,
        setStepData,

        currentUser,
        setCurrentUser,
    };

    useEffect(() => {
        let record;
        let currentId;
        let currentSessions;
        // 加载对话记录
        const loadSessions = async () => {
            // 侧边栏对话记录
            const { data } = await initialSessions();
            const { sessionsRecord, sessions } = data || {};

            record = Array.isArray(sessionsRecord) ? sessionsRecord : [];
            setSessionsRecord(record);

            currentId = record.at(0)?.id;
            setSessionsId(currentId);

            currentSessions = Array.isArray(sessions) ? sessions : [];
            setSessions(currentSessions);

            setIsAgented(currentSessions?.at(-1)?.isAgented ?? 0);
        };
        loadSessions();
    }, []);

    return (
        <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
    );
}

// 通用工具
// 只有在ChatProvider，也就是ChatContext.Provider包裹的标签下才会计算出ChatContext携带的数据
export function useChatContext() {
    const chat = useContext(ChatContext);
    if (!chat) throw new Error("useChat 必须在 ChatProvider 内使用");
    return chat;
}
