"use client";
import { useState, useRef, useContext, createContext, useEffect } from "react";
import {
  loadSessions,
  loadMemoryConfig,
  PROVIDERS,
  saveMemoryConfig,
} from "../lib/index.js";
// 创建频道
const ChatContext = createContext();

// 返回包裹标签
export function ChatProvider({ children }) {
  // 全部对话
  const [totalTalks, setTotalTalks] = useState([]);

  // 当前会话id
  const [currentSessionId, setCurrentSessionId] = useState(null);

  // 记忆配置
  const memoryConfig = useRef(null);

  // 记忆模型厂商
  const [modelsOrigin, setModelsOrigin] = useState(null);

  // 记忆模型
  const [model, setModel] = useState(null);

  // 模型列表
  const [modelsList, setModelsList] = useState();

  // 推导对话数据
  const deferCurrentTalk = totalTalks.find(
    (t) => t.id === currentSessionId,
  ) || { id: null, title: "", sessions: [], lastQueryTime: null };

  // 推导侧边栏对话记录
  const deferSidebarTalksRecord =
    [...totalTalks]
      .sort((a, b) => b.lastQueryTime - a.lastQueryTime)
      .slice(0, 6) || [];

  const value = {
    totalTalks,
    setTotalTalks,
    currentSessionId,
    setCurrentSessionId,
    deferCurrentTalk,
    deferSidebarTalksRecord,
    modelsOrigin,
    setModelsOrigin,
    model,
    setModel,
    modelsList,
    setModelsList,
    memoryConfig,
  };

  useEffect(() => {
    // 读取用户数据
    memoryConfig.current = loadMemoryConfig();

    const memory = memoryConfig.current;
    console.log(memoryConfig.current);

    // 新用户/未登录
    if (
      !memory ||
      (memory.lastSessionId &&
        new Date().getTime() - memory.lastQueryTime > memory.maxAge)
    ) {
      // 导航到首页
      // ...
      console.log("首页");
      saveMemoryConfig({
        maxAge: 36000,
        lastModelOriginId: PROVIDERS[0].id,
        lastModelId: PROVIDERS[0].models[0].id,
      });
      return;
    }

    // 用户数据有效，读取最后一次对话的目标id
    setCurrentSessionId(memory.lastSessionId);
    console.log("记忆对话id", memory.lastSessionId);

    // 厂商设置
    const origin =
      PROVIDERS.find((p) => p.id === memory.lastModelOriginId) || PROVIDERS[0];
    setModelsOrigin(origin);

    // 模型更新
    setModel(
      origin.models.find((m) => m.id === memoryConfig.current.lastModelId) ||
        origin.models[0],
    );

    // 模型列表更新
    setModelsList(origin.models);

    // 恢复对话数据
    const { success, sessions } = loadSessions();

    // 重渲染
    if (success) setTotalTalks(sessions);
  }, []);

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

// 通用工具
// 只有在ChatProvider，也就是ChatContext.Provider包裹的标签下才会计算出ChatContext携带的数据
export function useChatContext() {
  const chat = useContext(ChatContext);
  if (!chat) throw new Error("useChat 必须在 ChatProvider 内使用");
  return chat;
}
