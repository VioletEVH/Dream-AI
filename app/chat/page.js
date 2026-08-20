"use client";
import { useState, useRef, useEffect } from "react";
import { Trash, RefreshCw, Copy, Share, Loader, Square } from "lucide-react";
import "../asset/chat.css";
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
  const updaterDelta = (delta, groupId) => {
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
      // 发送对话历史
      await selectModel(history, groupId);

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
            ? "请重新检查输入内容"
            : status === 401
              ? "用户未登录"
              : status === 403
                ? "用户未授权"
                : status === 404
                  ? "资源不存在"
                  : "服务内部错误";

        // 更新请求状态
        setRequest({
          status: "error",
          message: message,
        });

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
        setNotice((prev) =>
          prev.map((p) =>
            p.groupId === groupId && p.role === "assistant"
              ? { ...p, content: message }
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
      console.error("请求遇到问题", err.stack);
      setRequest({
        status: "error",
        message: message,
      });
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
    const history = retrySendHistory(groupId);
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

  // 请求模型函数
  const modelRequest = async (messages, groupId) => {
    // 创建中止器
    const controller = new AbortController();
    abortRef.current = controller;

    // 构建fetch请求
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ messages: messages }),
      signal: controller.signal,
    });

    // 状态判断
    if (!res.ok) {
      const detail = await res.text();
      console.error("错误", detail);
      const error = new Error();
      error.name = "HTTP Error";
      error.status = res.status;
      error.detail = detail;
      throw error;
    }

    // 流式读取
    // 响应体读取器
    const reader = res.body.getReader();

    // SSE字符数组解析器
    const decoder = new TextDecoder("utf8");

    // 收集回复内容
    let buffer = "";

    while (true) {
      // 读取内容
      // 获得字符数组value
      const { done, value } = await reader.read();
      if (done) break;

      // 解析字符数组
      const text = decoder.decode(value, { stream: true });

      // 拼接新字符串以及不完整的旧字符串
      buffer += text;

      // 处理消息不完整情况
      // 消息的存在形式可能：'data:...\n\n data:...\'
      const parts = buffer.split("\n\n");

      // 导出永远可能残缺的最后一段字符串
      buffer = parts.pop();

      for (let part of parts) {
        // 清洗复杂数据
        // 数据可能形式： " id
        //                 event
        //                 data "
        const data = part.split("\n").find((d) => d.startsWith("data:"));
        if (!data) continue;

        // 只获取data的对象内容
        const json = data.slice(5).trim();

        // SSE数据结束的标志：最后一组数据的data为"[DONE]"
        if (json === "[DONE]") break;
        try {
          // 解析JSON字符串
          const parse = JSON.parse(json);

          // 获取每段data的回复内容
          const delta = parse.choices?.[0].delta?.content;
          console.log(delta);
          if (delta) {
            updaterDelta(delta, groupId);
          }
        } catch (err) {
          console.warn("解析JSON数据时遇到问题，已跳过", json);
        }
      }
    }
  };
  const selectModel = async (m = null, groupId = null) => {
    return m ? modelRequest(m, groupId) : testReponse();
  };

  // 终止请求函数
  const handleAbortResponse = () => {
    abortRef.current?.abort();
  };

  // 消息菜单选项
  // 删除消息
  const handleNoticeDelete = (id) => {
    handleAbortResponse();
    setNotice((prev) => prev.filter((p) => p.groupId !== id));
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
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: "smooth",
    });
  }, [notice]);
  return (
    <div className="relative w-full h-dvh px-4 py-4 grid grid-cols-[25%_50%_25%]">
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
            <div key={n.id} className="w-full flex flex-col gap-4">
              {/* 消息时间 */}
              {n.role === "user" && (
                <p className="text-xl text-center">{n.time}</p>
              )}

              {/* 用户消息区域 */}
              {n.role === "user" && (
                <div className={`w-full flex justify-end items-top gap-2`}>
                  {/* 消息框 */}
                  <div className="group relative max-w-[75%]">
                    <div className="w-full px-6 py-2 bg-[#1a1a1a] rounded-xl text-xl wrap-break-word">
                      <p className="select-none">
                        {n.role === "user" && n.content}
                      </p>
                      {/* 内容菜单选项 */}
                      <div
                        className="absolute top-full right-0 p-2 pr-0
                                   flex-center gap-4 pointer-events-none
                                    opacity-0 duration-100 ease-linear
                                    group-hover:opacity-100 group-hover:pointer-events-auto "
                      >
                        <Trash
                          onClick={() => handleNoticeDelete(n.groupId)}
                          className="notice-option"
                        ></Trash>
                        <RefreshCw
                          onClick={() => handleRetryRequest(n.groupId)}
                          className="notice-option"
                        ></RefreshCw>
                        <Copy
                          onClick={() => handleNoticeCopy(n.content)}
                          className="notice-option"
                        ></Copy>
                        <Share className="notice-option"></Share>
                      </div>
                    </div>
                  </div>

                  {/* 用户头像 */}
                  <div className="w-12 h-12 rounded-full shrink-0 bg-[#1a1a1a] cursor-pointer">
                    <img className="object-cover" />
                  </div>
                </div>
              )}
              {/* AI消息区域 */}
              {n.role === "assistant" && (
                <div className={`w-full flex justify-start items-top gap-2 `}>
                  {/* 模型头像 */}
                  <div className="w-12 h-12 rounded-full shrink-0 bg-[#1a1a1a] cursor-pointer">
                    <img className="object-cover" />
                  </div>

                  {/* 模型回复区域 */}
                  {/* 等待过程占位气泡 */}
                  {request.status === "loading" &&
                    n.content === "" &&
                    request.groupId === n.groupId && (
                      <div className="relative w-[10%] flex-center bg-[#1a1a1a] rounded-xl">
                        <Loader className="response-loading"></Loader>
                      </div>
                    )}
                  {n.content !== "" && (
                    <div className="group relative max-w-[75%]">
                      <div className="w-full px-6 py-4 bg-[#1a1a1a] rounded-xl text-xl wrap-break-word">
                        {/* 内容菜单选项 */}
                        <div
                          className="absolute top-full left-0 p-2 pr-0
                                   flex-center gap-4 pointer-events-none
                                    opacity-0 duration-100 ease-linear
                                    group-hover:opacity-100 group-hover:pointer-events-auto "
                        >
                          <Trash
                            onClick={() => handleNoticeDelete(n.groupId)}
                            className="notice-option"
                          ></Trash>
                          <RefreshCw
                            onClick={() => handleRetryRequest(n.groupId)}
                            className="notice-option"
                          ></RefreshCw>
                          <Copy
                            onClick={() => handleNoticeCopy(n.content)}
                            className="notice-option"
                          ></Copy>
                          <Share className="notice-option"></Share>
                        </div>
                        {/* 回复内容 */}
                        <p className="select-none leading-8 tracking-normal">
                          {n.content}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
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
        className={`w-full sm:w-4/5 md:w-3/4 lg:w-2/3 xl:w-1/2
                   h-12 sm:h-20 md:h-24 lg:h-28 
                   absolute bottom-8 left-[50%]
                   transition-all duration-150 ease-linear translate-x-[-50%]
                   ${notice.length > 0 ? "translate-y-0 " : "translate-y-[-200%] "}
                   `}
      >
        <div className="relative w-full h-full">
          <textarea
            onKeyDown={(e) => handleEnterKey(e)}
            className="w-full h-full
                   rounded-md shadow-[0_0_2px_white] resize-none
                   px-4 py-2
                   focus:outline-none focus:ring-white focus:ring-1
                    "
            name="input"
            value={inputValue}
            maxLength="100"
            placeholder="请输入你的需求吧"
            onChange={(e) => handleInput(e.target.value)}
          ></textarea>
          {/* 功能按钮区域 */}
          <div
            className="absolute bottom-[10%] right-[3%] 
                        flex justify-center items-center gap-8"
          >
            {/* 终止回复按钮 */}
            {request.status === "loading" && (
              <div
                onClick={() => handleAbortResponse()}
                className="rounded-[10px] bg-[#242424] p-2"
              >
                <Square className="cursor-pointer hover:scale-125 hover:text-[#ff1e00df] duration-100 ease-linear transition-all"></Square>
              </div>
            )}

            {/* 输入提交按钮 */}
            <button
              className={`
                      w-auto h-auto py-1.5 px-4
                      rounded-md bg-[#3171f2] cursor-pointer
                      transition-all duration-150 ease-linear
                      disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-[#79a6ff] 
                      ${
                        inputValue.trim() !== "" &&
                        "hover:bg-[#79a6ff] hover:text-[black]active:bg-[#3171f2] active:text-[white] active:scale-90"
                      }
                      `}
              disabled={
                request.status === "loading" || inputValue.trim() === ""
              }
              onClick={() => handleNewRequest()}
            >
              <span>{request.status === "loading" ? "Loading" : "Enter"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
