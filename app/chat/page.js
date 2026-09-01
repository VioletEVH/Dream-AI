/* eslint-disable react-hooks/set-state-in-effect */
"use client";
import { useState, useRef, useEffect } from "react";
import {
  ArrowDown,
  PencilLine,
  Trash2,
  ChevronsUpDown,
  Brain,
} from "lucide-react";
import "../asset/chat.css";
import { InputArea, MessageBubble, SidebarRow } from "../components/index.js";
import {
  streamRequest,
  loadSessions,
  saveSessions,
  loadUserConfig,
  saveUserConfig,
  makeMsg,
  timeCut,
  newTalkAndRecord,
  funcConfig,
} from "../lib/index.js";
import PrimaryTaost from "../components/PrimaryToast.jsx";
export default function Chat() {
  // 终止最新对话
  const abortRef = useRef(null);

  // 用户数据
  const userConfig = useRef(null);

  // DOM_ref
  const brandRef = useRef(null);
  const listRef = useRef(null);

  // DOM控制器
  // 向下滚动按钮
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [follow, setFollow] = useState(true);

  // 删除对话记录确认
  const [deleteConfirm, setDeleteConfirm] = useState({
    show: false,
    id: null,
  });

  // 当前对话id
  const [currentSessionId, setCurrentSessionId] = useState(null);

  // 全部对话信息
  const [totalTalks, setTotalTalks] = useState([]);

  // 输入值
  const [inputValue, setInputValue] = useState("");

  // 请求状态
  const [request, setRequest] = useState({
    status: "idle", // 'idle','loading','error'
    message: "",
  });

  // 推导对话数据
  const deferCurrentTalk = totalTalks.find(
    (t) => t.id === currentSessionId,
  ) || { id: null, title: "", sessions: [], lastQueryTime: null };

  // 推导侧边栏对话记录
  const deferSidebarTalksRecord =
    [...totalTalks]
      .sort((a, b) => b.lastQueryTime - a.lastQueryTime)
      .slice(0, 6) || [];

  // ai回复内容设置
  const setAiContent = (sessionId, groupId, message) => {
    setTotalTalks((prev) =>
      prev.map((p) =>
        p.id === sessionId
          ? {
              ...p,
              sessions: p.sessions.map((s) =>
                s.groupId === groupId && s.role === "assistant"
                  ? { ...s, content: message }
                  : s,
              ),
              lastQueryTime: new Date().getTime(),
            }
          : p,
      ),
    );
  };

  // 流式更新函数
  const updaterDelta = (sessionId, groupId, delta) => {
    setTotalTalks((prev) =>
      prev.map((p) =>
        p.id === sessionId
          ? {
              ...p,
              sessions: p.sessions.map((s) =>
                s.groupId === groupId && s.role === "assistant"
                  ? { ...s, content: s.content + delta }
                  : s,
              ),
              lastQueryTime: new Date().getTime(),
            }
          : p,
      ),
    );
  };

  // 对话发送器
  const sendRequest = async (history, groupId, sessionId) => {
    // 更新请求状态
    setRequest({
      status: "loading",
      message: "正在请求,请等待片刻",
      groupId: groupId,
    });

    try {
      // 创建终止器
      const controller = new AbortController();
      abortRef.current = controller;
      console.log("对话发送器接收轮次id", groupId);

      // 发送对话历史
      await streamRequest(history, {
        signal: controller.signal,
        onDelta: (delta) => updaterDelta(sessionId, groupId, delta),
      });
      setRequest({
        status: "idle",
        message: "请求成功",
        groupId: null,
      });
    } catch (err) {
      // HTTP错误分支
      if (err.name === "HTTP Error") {
        const status = err.status;
        const message =
          status === 400
            ? "请重新检查输入内容."
            : status === 401
              ? "用户未登录."
              : status === 403
                ? "用户未授权."
                : status === 404
                  ? "资源不存在."
                  : "服务内部错误.";

        // 更新请求状态
        setRequest({
          status: "error",
          message: message,
        });
        setAiContent(sessionId, groupId, message);

        // 打印错误信息
        console.warn(`HTTP  + ${status} : ${message}`);
        console.error(err.detail);
        console.error(err.stack);

        return;
      }

      // 请求终止
      if (err.name === "AbortError") {
        const message = "请求已终止。";
        // 重置请求状态
        setRequest({
          status: "abort",
          message: message,
        });

        // ai回复显示
        setTotalTalks((prev) =>
          prev.map((p) =>
            p.id === currentSessionId
              ? {
                  ...p,
                  sessions: p.sessions.map((s) => {
                    const delta = s.find(
                      (d) => d.groupId === groupId && d.role === "assistant",
                    ).content;
                    if (delta) {
                      return s.map((e) =>
                        e.groupId === groupId && e.role === "assistant"
                          ? { ...e, content: delta }
                          : e,
                      );
                    } else {
                      return s.map((f) =>
                        f.groupId === groupId && f.role === "assistant"
                          ? { ...f, content: message }
                          : f,
                      );
                    }
                  }),
                  lastQueryTime: new Date().getTime(),
                }
              : p,
          ),
        );

        // 重置终止控制器
        abortRef.current = null;

        // 打印信息
        console.warn(err.message);
        console.error(err);

        return;
      }

      const message = "请求遇到问题，请重试";
      console.error("请求遇到问题", err.stack);
      setRequest({
        status: "error",
        message: message,
      });
      setAiContent(sessionId, groupId, message);
    }
  };

  // 更新并保存对话
  const updateAndSaveSessions = (sessions) => {
    let talkConfig = { id: null, title: "", lastQueryTime: null, sessions: [] };
    if (!currentSessionId) {
      talkConfig = {
        id: crypto.randomUUID(),
        title: inputValue.trim(),
        sessions: sessions,
        lastQueryTime: new Date().getTime(),
      };
      setCurrentSessionId(talkConfig.id);
    } else {
      talkConfig = {
        ...deferCurrentTalk,
        sessions: sessions,
        lastQueryTime: new Date().getTime(),
      };
    }
    setTotalTalks((prev) => [
      ...prev.filter((p) => p.id !== talkConfig.id),
      talkConfig,
    ]);

    // 保存用户数据
    saveUserConfig({
      ...userConfig.current,
      lastSessionId: talkConfig.id,
      lastQueryTime: talkConfig.lastQueryTime,
    });
    return talkConfig;
  };

  // 创建新对话
  const handleCreateNewTalk = () => {
    // 清空当前对话id
    setCurrentSessionId(null);

    // 重置输入框
    setInputValue("");
  };

  // 生成普通对话函数
  const createNormalSessions = () => {
    // 提取当前对话轮数
    const groupId = crypto.randomUUID();
    console.log("已生成当前轮次id", groupId);

    // 生成单条对话
    const userMsg = makeMsg("user", inputValue, groupId);
    const aiMsg = makeMsg("assistant", "", groupId);

    // 发送给ai的历史对话
    const history = [...deferCurrentTalk.sessions, userMsg];

    // 当前的历史对话
    const sessions = [...deferCurrentTalk.sessions, userMsg, aiMsg];

    // 返回相关的对话数据
    return { groupId, history, sessions };
  };

  // 重说函数
  const retrySendHistory = (groupId) => {
    const sessions = totalTalks.find(
      (t) => t.id === currentSessionId,
    )?.sessions;
    const index = sessions.findIndex(
      (s) => s.groupId === groupId && s.role === "user",
    );
    if (index !== -1) {
      // 截取当前轮及之前的对话历史
      const history = sessions.slice(0, index + 1);

      // ai占位气泡
      const aiMsg = makeMsg("assistant", "", groupId);
      const newMsg = [...history, aiMsg];

      // 更新state对话列表
      setTotalTalks((prev) =>
        prev.map((p) =>
          p.id === currentSessionId
            ? {
                ...p,
                sessions: newMsg,
                lastQueryTime: new Date().getTime(),
              }
            : p,
        ),
      );

      return { history, newMsg };
    }
  };

  // 处理普通对话事件
  const handleNormalRequest = async () => {
    // 条件控制
    if (request.status === "loading") return;
    if (inputValue.trim() === "") return;

    // 生成对话
    const { history, groupId, sessions } = createNormalSessions();

    // 更新数据
    const { id } = updateAndSaveSessions(sessions);

    // 重置输入框
    setInputValue("");

    // 发送请求
    sendRequest(history, groupId, id);
  };

  // 处理重说事件
  const handleRetryRequest = async (groupId) => {
    if (request.status === "loading") return;
    const { history } = retrySendHistory(groupId);
    if (!history) return;

    // 重置输入框
    setInputValue("");

    // 请求
    sendRequest(history, groupId, currentSessionId);
  };

  // 侧边栏切换对话
  const handleClickSidebarTalk = (id) => {
    // 条件判定
    if (id === currentSessionId) return;

    // 更新访问时间
    setTotalTalks((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, lastQueryTime: new Date().getTime() } : p,
      ),
    );

    // 设置为目标对话的id
    // 重渲染目标对话
    setCurrentSessionId(id);

    // 保存用户数据
    saveUserConfig({
      ...userConfig,
      lastSessionId: id,
      lastQueryTime: new Date().getTime(),
    });
  };

  // 侧边栏对话功能
  const handleSidebarClick = (prop) => {
    const config = {
      plus: handleCreateNewTalk,
    };
    config[prop.id]?.();
  };

  // 终止请求函数
  const handleAbortResponse = () => {
    abortRef.current?.abort();
  };

  // 消息菜单选项
  // 删除消息
  const handleNoticeDelete = (groupId) => {
    // 终止请求
    if (groupId === deferCurrentTalk?.sessions.at(-1)?.groupId)
      handleAbortResponse();

    // 更新对话列表
    setTotalTalks((prev) => {
      // 先计算删除后的数组
      const updateSessions = prev
        .find((p) => p.id === currentSessionId)
        ?.sessions.filter((f) => f.groupId !== groupId);

      // 判断长度是否需要删除整体数据
      if (updateSessions.length === 0) {
        return [...prev.filter((p) => p.id !== currentSessionId)];
      }

      // 正常删除
      return prev.map((p) =>
        p.id === currentSessionId
          ? {
              ...p,
              sessions: updateSessions,
              lastQueryTime: new Date().getTime(),
            }
          : p,
      );
    });
  };

  // 删除侧边栏记录
  const handleConfirmDelete = (id) => {
    setDeleteConfirm({ show: true, id: id });
  };

  const handleDeleteSidebarTalk = () => {
    setTotalTalks((prev) => [...prev.filter((p) => p.id !== deleteConfirm.id)]);
    setDeleteConfirm({ id: null, show: false });
  };

  const handleCancelDeleteSidebarTalk = () => {
    setDeleteConfirm({ id: null, show: false });
  };

  // 复制消息
  const handleNoticeCopy = async (content) => {
    await navigator.clipboard.writeText(content);
  };

  // 处理输入
  const handleInput = (value) => {
    setInputValue(value);
  };

  // 回车键
  const handleEnterKey = (e) => {
    // 回车键和shift共同使用为换行，需排除这种情况下处理单回车键事件
    if (e.key === "Enter" && !e.shiftKey) {
      // 条件控制
      if (inputValue.trim() === "") return;

      // 控制输入法时的回车
      if (e.nativeEvent.isComposing) return;

      // 回车是换行键，自身的本质工作会插入一个换行符，将回车打造为发送消息的功能键，需禁掉自身的原始行为
      e.preventDefault();

      // 将回车键的功能真正呈现为发送消息
      handleNormalRequest();
    }
  };

  // 子组件状态
  // 加载占位气泡
  const isLoadingBubbleShowed = ({ role, content, groupId }) => {
    return (
      // role为AI时显示加载占位气泡
      role === "assistant" &&
      // 只在请求时显示
      request.status === "loading" &&
      // 出现内容时消失
      !content &&
      request.groupId === groupId
    );
  };

  // 滚动底部
  const scrollToBottom = () => {
    const el = listRef.current;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: "smooth",
    });
  };
  useEffect(() => {
    console.log(request);
  }, [request]);

  // 初始化恢复用户数据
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

  // 防抖保存对话数据
  useEffect(() => {
    console.log("全部对话记录", totalTalks);
    // 防抖保存
    const id = setTimeout(() => {
      saveSessions(totalTalks);
    }, 1000);
    return () => {
      clearTimeout(id);
    };
  }, [totalTalks]);

  // 滚动监听
  useEffect(() => {
    // 设置最小滚动距离容许向上翻滚微小距离查看内容
    // 写在前面禁止notice的流式滚动
    if (!follow) return;
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [deferCurrentTalk.sessions, follow]);

  // 向下滚动按钮监听
  // 事件监听器在每一次触发滚动都会执行handleScroll监测滚动值
  // 滚动按钮和最小滚动距离会不断地更新
  useEffect(() => {
    const el = listRef.current;
    const handleScroll = () => {
      const { scrollHeight, clientHeight, scrollTop } = el;
      const distance = scrollHeight - clientHeight - scrollTop;
      setShowScrollButton(distance > 200);
      setFollow(distance < 15);
    };
    el.addEventListener("scroll", handleScroll);
    return () => {
      el.removeEventListener("scroll", handleScroll);
    };
  }, []);
  return (
    <div className="relative z-20 w-full h-dvh grid grid-cols-[16rem_1fr_16rem] [grid-template-areas:'left_main_right']">
      {/* 底部滚动按钮 */}
      {showScrollButton && (
        <div
          onClick={() => scrollToBottom()}
          className="absolute bottom-[2%] right-[2%] p-2 rounded-full bg-[#141414] shadow-[0_0_0_2px_#646464] cursor-pointer 
          ease-linear duration-150 transition-all 
          hover:bg-[#343434] hover:text-[#f02e24]"
        >
          <ArrowDown></ArrowDown>
        </div>
      )}
      {/* 删除确认弹窗 */}
      <PrimaryTaost
        visible={deleteConfirm.show}
        message="请确认是否删除指定对话记录"
        onSured={() => handleDeleteSidebarTalk()}
        onAborted={() => handleCancelDeleteSidebarTalk()}
      ></PrimaryTaost>

      {/* 侧边栏 */}
      <aside className="hidden w-64 h-dvh lg:block [grid-area:left]">
        <div className="w-full h-full border-r-[#2c2c2c] border-r-2">
          <div className="w-full h-full flex flex-col px-4 gap-4">
            {/* 商标 */}
            <h1 className="text-center text-3xl pt-4">AI Agent</h1>

            {/* 模型状态 */}
            <div className="w-full pt-6">
              <div className="relative py-1.5 rounded-2xl shadow-[0_0_0_2px_#242424] cursor-pointer transition duraion-150 ease-linear hover:bg-[#f6261b]">
                <p className="text-center">Claude-opus5-high</p>
                <ChevronsUpDown className="absolute top-1/2 right-2 -translate-y-1/2 scale-60"></ChevronsUpDown>
              </div>
            </div>

            {/* 会话控制 */}
            <div className="w-full flex flex-col gap-2 pt-4">
              {newTalkAndRecord.map((prop) => (
                <div
                  key={prop.id}
                  className="w-full"
                  onClick={() => handleSidebarClick(prop)}
                >
                  <SidebarRow icon={prop.icon} text={prop.label}></SidebarRow>
                </div>
              ))}
            </div>

            {/* 历史对话 */}
            <div className="w-full flex-1 min-h-0 mt-4">
              <p className="pl-6 text-[#6e6e6e]">对话记录</p>
              <div className="max-h-48 flex flex-col py-4 gap-2 overflow-y-scroll scrollbar-hide overflow-hidden">
                {deferSidebarTalksRecord.map((t) => (
                  <div key={t.id} className="relative ">
                    <SidebarRow
                      text={t.title}
                      isSelected={t.id === currentSessionId}
                      onSelected={() => handleClickSidebarTalk(t.id)}
                      classCustome={"pr-8 rounded-xl"}
                    ></SidebarRow>
                    <Trash2
                      onClick={() => handleConfirmDelete(t.id)}
                      className="absolute top-1/2 right-1/20 -translate-y-1/2 scale-75 cursor-pointer
                             transition-all duration-100 ease-linear hover:scale-110 hover:text-[red]"
                    ></Trash2>
                  </div>
                ))}
              </div>
            </div>

            {/* 功能区域 */}
            <div className="w-full flex flex-col gap-2">
              {funcConfig.map((f) => (
                <div key={f.id}>
                  <SidebarRow icon={f.icon} text={f.label}></SidebarRow>
                </div>
              ))}
            </div>

            {/* 用户区域 */}
            <div className="flex justify-start items-center gap-4 pl-4 py-2  border-t-2 border-t-[#303030]">
              <div className="w-8 h-8  rounded-full bg-[#141414] cursor-pointer transition-all duration-100 ease-linear hover:scale-125"></div>
              <p className="text-[#959595] cursor-pointer transition-all duration-100 ease-linear hover:text-[#F5F7FF]">
                汐海仅有玄
              </p>
            </div>
          </div>
        </div>
      </aside>
      {/* 对话区域 */}

      <main
        ref={listRef}
        className="relative w-full h-dvh bg-[#101010] overflow-y-scroll scrollbar-hide [grid-area:main]"
      >
        {/* 模糊顶栏 */}
        <div
          className="fixed w-full h-[8%] flex flex-col z-10 bg-[#101010]
                mask-[linear-gradient(to_bottom,#101010_0%,#101010_80%,transparent_100%)]"
        ></div>
        {/* 用户列表渲染输入内容 */}
        <div className="w-full flex flex-col gap-12 px-8 pt-[8%] pb-[20%]">
          {deferCurrentTalk?.sessions?.map((n) => (
            <div
              key={n.id}
              className={`w-full flex ${n.role === "user" ? "justify-end " : "justify-start"}`}
            >
              <div className="min-w-0 max-w-full flex flex-col">
                <div className="flex flex-col gap-2">
                  {/* 对话信息 */}
                  {n.role === "assistant" && (
                    <div className="flex justify-start items-center gap-2 pl-4">
                      <Brain className="scale-75"></Brain>
                      <p>Claude-opus5-high</p>
                      <time className="ml-2">{timeCut(n.time)}</time>
                    </div>
                  )}
                  <div className="min-w-0 w-fit">
                    <MessageBubble
                      content={n.content}
                      isLoadingBubbleShowed={isLoadingBubbleShowed(n)}
                      groupId={n.groupId}
                      role={n.role}
                      onCopy={() => handleNoticeCopy(n.id)}
                      onDelete={() => handleNoticeDelete(n.groupId)}
                      onRetry={() => handleRetryRequest(n.groupId)}
                    ></MessageBubble>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
      <aside className="hidden w-64 lg:block bg-[#101010] [grid-area:right]"></aside>
      {/* 商标文字 */}
      <div
        ref={brandRef}
        className={`flex justify-between items-center gap-4 
                    absolute top-[32%] left-[50%] text-2xl cursor-pointer 
                    transition-all duration-100 blur-[0] ease-linear  translate-x-[-50%]
                    ${deferCurrentTalk?.sessions?.length > 0 ? "opacity-0 blur-sm scale-80 pointer-events-none" : ""} `}
      >
        <span className="text-4xl ">௹</span>
        <h1>AI CHAT</h1>
      </div>

      {/* 输入区域 */}
      <div
        className={`absolute bottom-2 left-[50%] -translate-x-1/2
                    flex justify-center items-center
                    w-full max-w-3xl px-6
                    h-20 md:h-28 max-h-60
                    transition-all duration-150 ease-linear
             ${deferCurrentTalk?.sessions?.length > 0 ? "translate-y-0" : "translate-y-[-200%] "}`}
      >
        <InputArea
          inputValue={inputValue}
          isLoading={request.status === "loading"}
          onAbort={handleAbortResponse}
          onEnter={handleEnterKey}
          onInput={handleInput}
          onSubmit={handleNormalRequest}
        ></InputArea>
      </div>
    </div>
  );
}
