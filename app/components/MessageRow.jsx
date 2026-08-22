import { Loader } from "lucide-react";
import { MessageBubble } from "./MessageBubble.jsx";
import "../asset/chat.css";
export function MessageRow({
  notice,
  isLoadingBubbleShowed,
  onDelete,
  onRetry,
  onCopy,
}) {
  // 获取对话信息
  const { groupId, content, time, role } = notice;

  // role判断
  const isUser = role === "user";

  // AI回复内容显示
  const isMessageShowed = () => {
    return content !== "";
  };

  // user/ai块横向排列顺序布局
  const flexRowOrder = () => {
    return isUser ? "" : "flex-row-reverse";
  };
  return (
    <div className="w-full flex flex-col gap-4">
      {/* 时间戳 */}
      {isUser && <p className={"text-xl text-center"}>{time}</p>}

      {/* 气泡区域 */}
      <div
        className={`w-full flex justify-end items-start gap-2  ${flexRowOrder()}`}
      >
        {isLoadingBubbleShowed
          ? {
              /* AI回复等待过程占位气泡 */
            }(
              <div className="w-[10%] flex-center bg-[#1a1a1a] rounded-xl">
                <Loader className="response-loading"></Loader>
              </div>,
            )
          : isMessageShowed() &&
            {
              /* 主体消息气泡 */
            }(
              <div className="max-w-[75%]">
                <MessageBubble
                  content={content}
                  groupId={groupId}
                  role={role}
                  onCopy={onCopy}
                  onDelete={onDelete}
                  onRetry={onRetry}
                ></MessageBubble>
              </div>,
            )}

        {/* 头像 */}
        <div className="w-12 h-12 rounded-full shrink-0 bg-[#1a1a1a] cursor-pointer">
          <img className="object-cover" />
        </div>
      </div>
    </div>
  );
}
