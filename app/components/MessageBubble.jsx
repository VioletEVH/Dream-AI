// ========== <!-->  消息气泡组件  <--!> ==========
import { Trash, RefreshCw, Copy, Share, Loader } from "lucide-react";
import "../asset/chat.css";
export function MessageBubble({
  content,
  isLoadingBubbleShowed,
  isMessageShowed,
  groupId,
  role,
  onDelete,
  onRetry,
  onCopy,
}) {
  // 气泡尾巴位置
  const bubbleTailPlaceStyle = (role) => {
    return role === "assistant" ? "-left-1.25" : "-right-1.25";
  };
  return (
    <div className="group relative w-full min-h-12 px-4 py-2 bg-[#1a1a1a] rounded-xl text-xl wrap-break-word">
      {/* 气泡尾巴 */}
      <div
        className={`absolute top-6.25 -translate-y-1/2 w-3 h-3 rotate-45 bg-[#1a1a1a] ${bubbleTailPlaceStyle(role)}`}
      ></div>
      {/* 加载占位气泡 */}
      {isLoadingBubbleShowed && (
        <div className="h-full flex justify-center items-center py-1">
          <Loader className="response-loading"></Loader>
        </div>
      )}
      {/* 内容段落 */}
      {isMessageShowed && (
        <p className="leading-8 tracking-normal">{content}</p>
      )}

      {/* 气泡菜单功能区 */}
      <div
        className={`absolute top-full p-2 pr-0
                            flex-center gap-4 pointer-events-none
                            opacity-0 duration-100 ease-linear
                            group-hover:opacity-100 group-hover:pointer-events-auto 
                            ${role === "user" ? "right-0" : "left-0"}
                            `}
      >
        <Trash
          onClick={() => onDelete(groupId)}
          className="notice-option"
        ></Trash>
        <RefreshCw
          onClick={() => onRetry(groupId)}
          className="notice-option"
        ></RefreshCw>
        <Copy onClick={() => onCopy(content)} className="notice-option"></Copy>
        <Share className="notice-option"></Share>
      </div>
    </div>
  );
}
