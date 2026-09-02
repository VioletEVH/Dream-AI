// ========== <!-->  消息气泡组件  <--!> ==========
import { Trash, RefreshCw, Copy, Loader } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import "../asset/chat.css";
export function MessageBubble({
  content,
  isLoadingBubbleShowed,
  groupId,
  role,
  onDelete,
  onRetry,
  onCopy,
}) {
  // AI回复内容显示
  const isMessageShowed = () => {
    return content !== "";
  };

  // 用户内容显示
  const getUserContent = () => {
    if (role === "user") return content;
  };
  return (
    <div
      className={`group relative w-full min-h-12 flex-center px-5 rounded-xl text-[18px] text-[#F5F7FF] wrap-break-word bg-[#181818] `}
    >
      {/* 加载占位气泡 */}
      {isLoadingBubbleShowed && (
        <div className="h-full flex justify-center items-center py-1">
          <Loader className="response-loading"></Loader>
        </div>
      )}
      {/* 内容段落 */}
      {isMessageShowed() && (
        <p className={`leading-8 tracking-normal whitespace-pre-wrap`}>
          {getUserContent()}
          {role === "assistant" && (
            <div
              className="prose prose-invert prose-lg max-w-none w-full overflow-x-auto
                prose-code:before:content-none prose-code:after:content-none
                prose-p:my-4 prose-p:mx-8  prose-headings:mt-3 prose-headings:mb-3
                prose-pre:overflow-x-auto"
            >
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {content}
              </ReactMarkdown>
            </div>
          )}
        </p>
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
      </div>
    </div>
  );
}
