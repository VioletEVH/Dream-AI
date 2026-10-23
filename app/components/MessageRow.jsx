import { Loader } from "lucide-react";
import { MessageBubble } from "./MessageBubble.jsx";
export function MessageRow({
  msg,
  isLoadingBubbleShowed,
  onDelete,
  onRetry,
  onCopy,
}) {
  // 获取对话信息
  const { groupId, content, time, role } = msg;

  // role判断
  const isUser = role === "user";

  return (
    <div
      className={`flex items-center ${isUser ? "justify-end" : "justify-start"}`}
    >
      <MessageBubble
        content={content}
        time={time}
        isLoadingBubbleShowed={isLoadingBubbleShowed}
        groupId={groupId}
        role={role}
        onCopy={onCopy}
        onDelete={onDelete}
        onRetry={onRetry}
      ></MessageBubble>
    </div>
  );
}
