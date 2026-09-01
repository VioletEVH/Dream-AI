"use client";
import { useState, useRef, useContext, createContext, useEffect } from "react";
import { loadSessions, loadUserConfig } from "../lib/index.js";
// 创建频道
const ChatContext = createContext();

// 返回包裹标签
export function ChatProvider({ children }) {
  // 全部对话
  const [totalTalks, setTotalTalks] = useState([]);

  // 当前会话id
  const [currentSessionId, setCurrentSessionId] = useState(null);

  // 推导对话数据
  const deferCurrentTalk = totalTalks.find(
    (t) => t.id === currentSessionId,
  ) || { id: null, title: "", sessions: [], lastQueryTime: null };

  // 推导侧边栏对话记录
  const deferSidebarTalksRecord =
    [...totalTalks]
      .sort((a, b) => b.lastQueryTime - a.lastQueryTime)
      .slice(0, 6) || [];

  // 用户配置
  const userConfig = useRef(null);

  const value = {
    totalTalks,
    setTotalTalks,
    currentSessionId,
    setCurrentSessionId,
    deferCurrentTalk,
    deferSidebarTalksRecord,
    userConfig,
  };

  useEffect(() => {
    //localStorage.clear();
    // 读取用户数据
    userConfig.current = loadUserConfig();

    const user = userConfig.current;
    console.log(userConfig.current);

    // 新用户/未登录
    if (
      !user ||
      (user.lastSessionId &&
        new Date().getTime() - user.lastQueryTime > user.maxAge)
    ) {
      // 导航到首页
      // ...
      console.log("首页");
      return;
    }

    // 用户数据有效，读取最后一次对话的目标id
    setCurrentSessionId(user.lastSessionId);
    console.log("记忆对话id", user.lastSessionId);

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
