"use client";
import { useState, useRef, useEffect } from "react";
import { ArrowDown } from "lucide-react";
import "../asset/chat.css";
import { InputArea, MessageRow } from "../components/index.js";
import { streamRequest } from "../lib/streamRequest.js";
export default function Chat() {
  // 对话id自增
  const noticeIdRef = useRef(1);

  // 对话轮数自增git
  const groupRef = useRef(1);

  // 终止最新对话
  const abortRef = useRef(null);

  // DOM_ref
  const brandRef = useRef(null);
  const listRef = useRef(null);

  // DOM控制器
  // 向下滚动按钮
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [follow, setFollow] = useState(true);

  // 对话列表
  const [notice, setNotice] = useState([]);

  // 输入值
  const [inputValue, setInputValue] = useState("");

  // 请求状态
  const [request, setRequest] = useState({
    status: "idle", // 'idle','loading','error'
    message: "",
  });

  // 生成单条对话
  const makeMsg = (role, content, groupId) => ({
    id: noticeIdRef.current++,
    role: role,
    content: content,
    groupId: groupId,
    time: new Date().toLocaleTimeString(),
  });

  // 流式更新函数
  const updaterDelta = (groupId, delta) => {
    setNotice((prev) =>
      prev.map((p) =>
        p.groupId === groupId && p.role === "assistant"
          ? { ...p, content: p.content + delta }
          : p,
      ),
    );
  };

  // 对话发送器
  const sendRequest = async (history, groupId) => {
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

      // 发送对话历史
      await streamRequest(history, {
        signal: controller.signal,
        onDelta: (delta) => updaterDelta(groupId, delta),
      });

      /*const fackResponse = await testReponse();
      setNotice((prev) =>
        prev.map((p) =>
          p.groupId === groupId && p.role === "assistant"
            ? { ...p, content: fackResponse }
            : p,
        ),
      );*/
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

        setNotice((prev) =>
          prev.map((p) =>
            p.groupId === groupId && p.role === "assistant"
              ? { ...p, content: message }
              : p,
          ),
        );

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
        setNotice((prev) => {
          const delta = prev.find(
            (d) => d.groupId === groupId && d.role === "assistant",
          ).content;
          if (delta) {
            return prev.map((p) =>
              p.groupId === groupId && p.role === "assistant"
                ? { ...p, content: delta }
                : p,
            );
          } else {
            return prev.map((p) =>
              p.groupId === groupId && p.role === "assistant"
                ? { ...p, content: message }
                : p,
            );
          }
        });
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
      setNotice((prev) =>
        prev.map((p) =>
          p.groupId === groupId && p.role === "assistant"
            ? { ...p, content: message }
            : p,
        ),
      );
    }
  };

  // 新对话函数
  const newSendHistory = () => {
    // 提取当前对话轮数
    const groupId = groupRef.current++;

    // 生成对话
    const userMsg = makeMsg("user", inputValue, groupId);
    const aiMsg = makeMsg("assistant", "", groupId);
    const history = [...notice, userMsg];

    // 更新最新对话列表
    setNotice((prev) => [...prev, userMsg, aiMsg]);
    setInputValue("");

    // 返回新对话历史
    return { history, groupId };
  };

  // 重说函数
  const retrySendHistory = (groupId) => {
    const index = notice.findIndex(
      (n) => n.groupId === groupId && n.role === "user",
    );
    if (index !== -1) {
      // 截取当前轮及之前的对话历史
      const history = notice.slice(0, index + 1);

      // ai占位气泡
      const aiMsg = makeMsg("assistant", "", groupId);

      console.log([...history, aiMsg]);

      // 更新state对话列表
      setNotice([...history, aiMsg]);

      return history;
    }
  };

  // 处理新对话事件
  const handleNewRequest = async () => {
    // 条件控制
    if (request.status === "loading") return;
    if (inputValue.trim() === "") return;

    // 创建对话并发送请求
    const { history, groupId } = newSendHistory();
    sendRequest(history, groupId);
  };

  // 处理重说事件
  const handleRetryRequest = async (groupId) => {
    if (request.status === "loading") return;
    const history = retrySendHistory(groupId);
    if (!history) return;
    sendRequest(history, groupId);
  };

  // 假回复测试
  const testReponse = async () => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        resolve("假回复");
      }, 2000);
    });
  };

  // 终止请求函数
  const handleAbortResponse = () => {
    abortRef.current?.abort();
  };

  // 消息菜单选项
  // 删除消息
  const handleNoticeDelete = (groupId) => {
    if (groupId === notice.at(-1)?.groupId) handleAbortResponse();
    setNotice((prev) => {
      return prev.filter((p) => p.groupId !== groupId);
    });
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
      handleNewRequest();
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
  // 监测值输出
  useEffect(() => {
    console.log(notice);
    console.log(inputValue);
  }, [notice, inputValue]);

  useEffect(() => {
    console.log(request);
  }, [request]);

  // 滚动监听
  useEffect(() => {
    // 设置最小滚动距离容许向上翻滚微小距离查看内容
    // 写在前面禁止notice的流式滚动
    if (!follow) return;
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [notice, follow]);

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
    <div className="relative w-full h-dvh px-4 py-4 grid grid-cols-[25%_50%_25%]">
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

      {/* 侧边栏 */}
      <div className="w-full"></div>
      {/* 对话区域 */}
      <div
        ref={listRef}
        className="w-full max-h-[70%] flex overflow-y-scroll scrollbar-hide"
      >
        {/* 用户列表渲染输入内容 */}
        <div className="w-full flex flex-col gap-12">
          {notice.map((n) => (
            <MessageRow
              key={n.id}
              msg={n}
              isLoadingBubbleShowed={isLoadingBubbleShowed(n)}
              onDelete={handleNoticeDelete}
              onCopy={handleNoticeCopy}
              onRetry={handleRetryRequest}
            ></MessageRow>
          ))}
        </div>
      </div>
      {/* 商标文字 */}
      <div
        ref={brandRef}
        className={`flex justify-between items-center gap-4 
                    absolute top-[32%] left-[50%] text-2xl cursor-pointer 
                    transition-all duration-100 blur-[0] ease-linear  translate-x-[-50%]
                    ${notice.length > 0 ? "opacity-0 blur-sm scale-80" : ""} `}
      >
        <span className="text-4xl ">௹</span>
        <h1>AI CHAT</h1>
      </div>

      {/* 输入区域 */}
      <div
        className={`absolute bottom-8 left-[50%] -translate-x-1/2
                    flex justify-center items-center
                    w-full max-w-3xl px-6
                    h-20 md:h-28 max-h-60
                    transition-all duration-150 ease-linear
             ${notice.length > 0 ? "translate-y-0 " : "translate-y-[-200%] "}`}
      >
        <InputArea
          inputValue={inputValue}
          isLoading={request.status === "loading"}
          onAbort={handleAbortResponse}
          onEnter={handleEnterKey}
          onInput={handleInput}
          onSubmit={handleNewRequest}
        ></InputArea>
      </div>
    </div>
  );
}
