"use client";
// 导入lucide图标库
import { ArrowDown, ChevronsUpDown, Trash2 } from "lucide-react";

// 导入自定义组件
import { SidebarRow, PrimaryTaost } from "../components/index.js";

// 导入react-hook
import { useState, useRef, useEffect } from "react";

// 导入侧边栏配置
import { newTalkAndRecord, funcConfig, PROVIDERS } from "../lib/index.js";

// 导入Context
import { useChatContext } from "../context/index.js";

// 导入lib工具
import { saveSessions, saveMemoryConfig } from "../lib/index.js";

// 导入CSS文件
import "../asset/chat.css";

// 导入路由
import Link from "next/link.js";
import { Auth } from "./auth.jsx";

// ========== 组件出口 ==========
export function MainLayoutShell({ children }) {
  // ========== 获取Context ==========

  // 对话记录_state + 当前对话id_state
  const {
    totalTalks,
    setTotalTalks,
    currentSessionId,
    setCurrentSessionId,
    deferCurrentTalk,
    deferSidebarTalksRecord,
    modelsOrigin,
    setModelsOrigin,
    setModel,
    setModelsList,
    memoryConfig,
  } = useChatContext();
  console.log("侧边栏测试记忆厂商", memoryConfig);
  // 路由切换的DOM
  const mainRef = useRef(null);

  // 模型厂商列表
  const [isModelsOriginShowed, setIsModelsOriginShowed] = useState(false);

  // DOM控制器
  // 向下滚动按钮
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [follow, setFollow] = useState(true);

  // 用户认证
  const [isAuthShowed, setIsAuthShowed] = useState(false);

  // 删除对话记录确认
  const [deleteConfirm, setDeleteConfirm] = useState({
    show: false,
    id: null,
  });

  // 关闭认证界面
  const handleCloseAuth = () => {
    setIsAuthShowed(false);
  };

  // 打开模型厂商列表
  const handleOpenModelsOriginList = () => {
    if (isModelsOriginShowed) {
      setIsModelsOriginShowed(false);
      return;
    }
    setIsModelsOriginShowed(true);
  };

  const handleCloseModelsOriginList = () => {
    setIsModelsOriginShowed(false);
  };

  // 模型厂商选择
  const handleSelectOrigin = (id) => {
    const origin = PROVIDERS.find((p) => p.id === id);

    // 更新厂商
    setModelsOrigin(origin);

    // 更新初始模型
    setModel(origin.models[0]);

    // 更新模型列表
    setModelsList(origin.models);
    handleCloseModelsOriginList();
    saveMemoryConfig({ ...memoryConfig.current, lastModelOriginId: id });
  };

  // 创建新对话
  const handleCreateNewTalk = () => {
    // 清空当前对话id
    setCurrentSessionId(null);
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
    saveMemoryConfig({
      ...memoryConfig,
      lastSessionId: id,
      lastQueryTime: new Date().getTime(),
    });
  };

  // 对话功能
  const handleSidebarClick = (prop) => {
    const config = {
      plus: handleCreateNewTalk,
    };
    config[prop.id]?.();
  };

  //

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

  // 滚动底部
  const scrollToBottom = () => {
    const el = mainRef.current;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: "smooth",
    });
  };

  // ========== 副作用监听——useEffect ==========
  // ===== 滚动监听 -----
  useEffect(() => {
    // 设置最小滚动距离容许向上翻滚微小距离查看内容
    // 写在前面禁止notice的流式滚动
    if (!follow) return;
    const el = mainRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [follow]);

  // 向下滚动按钮监听
  // 事件监听器在每一次触发滚动都会执行handleScroll监测滚动值
  // 滚动按钮和最小滚动距离会不断地更新
  useEffect(() => {
    const el = mainRef.current;
    const handleScroll = () => {
      const { scrollHeight, clientHeight, scrollTop } = el;
      const distance = scrollHeight - clientHeight - scrollTop;
      setShowScrollButton(distance > 200);
      setFollow(distance < 15);
    };
    el?.addEventListener("scroll", handleScroll);
    return () => {
      el?.removeEventListener("scroll", handleScroll);
    };
  }, []);
  // ===== end =====

  // ===== 对话数据监听 =====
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
  // ===== end =====

  return (
    <div
      className="relative z-20 w-full h-dvh 
                grid grid-cols-1 [grid-template-areas:'left_main'] lg:grid-cols-[16rem_1fr] 
    "
    >
      {/* 模糊顶栏 */}
      <div
        className="fixed w-full h-[8%] flex flex-col  bg-[#101010] z-18
                mask-[linear-gradient(to_bottom,#101010_0%,#101010_80%,transparent_100%)]"
      ></div>
      {/* 底部滚动按钮 */}
      {showScrollButton && (
        <div
          onClick={() => scrollToBottom()}
          className="absolute bottom-[2%] right-[2%] p-2 rounded-full bg-[#141414] shadow-[0_0_0_2px_#646464] cursor-pointer z-19
          ease-linear duration-150 transition-all 
          hover:bg-[#343434] hover:text-[#f02e24]"
        >
          <ArrowDown></ArrowDown>
        </div>
      )}
      {/* 删除确认弹窗 */}
      <PrimaryTaost
        className="z-19"
        visible={deleteConfirm.show}
        message="请确认是否删除指定对话记录"
        onSured={() => handleDeleteSidebarTalk()}
        onAborted={() => handleCancelDeleteSidebarTalk()}
      ></PrimaryTaost>
      {/* 左侧侧边栏 */}

      <aside className="hidden w-64 h-dvh lg:block [grid-area:left] z-19">
        <div className="w-full h-full border-r-[#2c2c2c] border-r-2">
          <div className="w-full h-full flex flex-col px-4 gap-4">
            {/* 商标 */}
            <h1 className="text-center text-3xl pt-4">AI Agent</h1>

            {/* 模型状态 */}
            <div
              tabIndex={0}
              onBlur={() => handleCloseModelsOriginList()}
              className="relative w-full pt-6"
            >
              <div
                onClick={() => handleOpenModelsOriginList()}
                className={`relative py-1.5 rounded-2xl shadow-[0_0_0_2px_#242424] cursor-pointer transition-short
                 hover:bg-[#f6261b] `}
              >
                <p className="text-center">{modelsOrigin?.name}</p>
                <ChevronsUpDown className="absolute top-1/2 right-2 -translate-y-1/2 scale-60"></ChevronsUpDown>
              </div>
              {/* 模型列表 */}
              <div
                className={`absolute top-0 -right-full w-full px-2 transition-short origin-left 
                 ${isModelsOriginShowed ? "opacity-100 scale-x-100  pointer-events-auto" : "opacity-0 scale-x-0 blur-md pointer-events-none"}`}
              >
                <div
                  className={`bg-[#141414] rounded-xl overflow-hidden flex flex-col shadow-[0_0_0_1px_#242424]`}
                >
                  {PROVIDERS.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => handleSelectOrigin(m.id)}
                      className={`flex-center py-2 px-2 transition-short  cursor-pointer
                          hover:bg-[#f6261b]
                          `}
                    >
                      {m.name}
                    </div>
                  ))}
                </div>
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
                  <Link href={`${prop.href}`}>
                    <SidebarRow icon={prop.icon} text={prop.label}></SidebarRow>
                  </Link>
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
                  <Link href={`${f.href}`}>
                    <SidebarRow icon={f.icon} text={f.label}></SidebarRow>
                  </Link>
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
        ref={mainRef}
        className="flex-1 min-w-0 [grid-area:main] bg-[#101010] overflow-y-scroll scrollbar-hide z-17"
      >
        {children}
      </main>
      {isAuthShowed && (
        <div className="absolute top-1/2 left-1/2 w-full h-full z-19 -translate-x-1/2 -translate-y-1/2">
          <Auth
            isShowed={isAuthShowed}
            onClose={() => handleCloseAuth()}
          ></Auth>
        </div>
      )}
    </div>
  );
}
