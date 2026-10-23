"use client";
import {
    Square,
    FolderUp,
    X,
    ArrowUp,
    Eye,
    Sparkle,
    GlobeX,
    GlobeCheck,
} from "lucide-react";
import { useChatContext } from "../context/index.js";
import { useAutoResize } from "../hooks/index.js";
import { useMemo } from "react";
import {
    ModelSelect,
    UploadFolder,
    ChatSettingsPanel,
    ThinkLevelSelect,
} from "./index.js";
import { PROVIDERS, supportsVision } from "../lib/index.js";
import { ACCEPT_ATTR, UPLOAD_LIMITS, AGENT_MODEL } from "../shared/index.js";

export function InputArea({
    inputValue,
    isLoading,
    onEnter,
    onInput,
    onAbort,
    onSubmit,
}) {
    const {
        model,
        setModel,
        attachments,
        isAgented,
        setIsAgented,
        thinkLevel,
        setThinkLevel,
        permitNetWork,
        setPermitNetWork,
        providerId,
    } = useChatContext();

    const visibleProviders = useMemo(() => {
        const hit = PROVIDERS.find((p) => p.id === providerId);
        return hit ? [hit] : PROVIDERS;
    }, [providerId]);

    const textareaRef = useAutoResize(inputValue, { maxRows: 10 });

    const handleUploadFiles = (e) => {
        attachments.addFiles(e.target.files);

        e.target.value = "";
    };

    const items = attachments.items;
    const hasFiles = items.length > 0;

    const hasContent = inputValue?.trim() !== "" || hasFiles;

    const needVisionModel = Boolean(
        attachments.hasImage && model?.id && !supportsVision(model.id),
    );

    const canSubmit =
        !isLoading &&
        hasContent &&
        !attachments.isUploading &&
        !attachments.hasError &&
        !needVisionModel;

    return (
        <div
            onMouseDown={(e) => {
                if (e.target !== e.currentTarget) return;
                e.preventDefault();
                textareaRef.current?.focus();
            }}
            className="w-full flex flex-col rounded-2xl bg-surface
                       ring-1 ring-line transition-short
                       focus-within:ring-2 focus-within:ring-accent"
        >
            {/* ---------------- 文件区 ----------------*/}
            {hasFiles && (
                <div className="flex flex-wrap items-center gap-2 px-3 pt-3">
                    {items.map((item) => (
                        <UploadFolder
                            key={item.localId}
                            item={item}
                            onRemove={() =>
                                attachments.removeItem(item.localId)
                            }
                            onRetry={() => attachments.retryItem(item.localId)}
                        />
                    ))}

                    {items.length > 1 && (
                        <button
                            type="button"
                            onClick={attachments.clearAll}
                            className="flex items-center gap-1 px-2 py-1 rounded-md
                                       text-xs text-fg-subtle cursor-pointer transition-short
                                       hover:bg-surface-3 hover:text-danger"
                        >
                            <X className="w-3 h-3" />
                            清空 {items.length} 个
                        </button>
                    )}
                </div>
            )}

            {needVisionModel && (
                <p
                    className="flex items-center gap-1.5 px-4 pt-2
                               text-xs text-warning"
                >
                    <Eye className="w-3.5 h-3.5 shrink-0" />
                    当前模型不支持识图，请在右下角切换到带「可看图」的模型
                </p>
            )}

            {/* ---------------- 文字区 ----------------*/}
            <textarea
                ref={textareaRef}
                rows={1}
                name="input"
                value={inputValue}
                placeholder="请输入你的需求吧"
                onKeyDown={onEnter}
                onChange={(e) => onInput(e.target.value)}
                className="w-full px-4 pt-3 pb-2 bg-transparent
                           text-fg placeholder:text-fg-faint
                           resize-none border-none outline-none
                           leading-7 scrollbar-hide"
            />

            {/* ---------------- 工具条 ----------------*/}
            <div className="flex items-center justify-between gap-2 px-3 pb-2">
                {/* 左：上传 + 移动端模型状态*/}
                <div className="flex-center gap-2">
                    <label
                        htmlFor="folderup"
                        title={`上传图片或纯文本文件（最多 ${UPLOAD_LIMITS.MAX_FILES_PER_MESSAGE} 个）`}
                        className="group flex items-center gap-1.5 px-2 py-1.5 rounded-lg
                               text-fg-subtle cursor-pointer transition-short
                               hover:bg-surface-3 hover:text-fg"
                    >
                        <FolderUp className="w-4.5 h-4.5 transition-short group-hover:scale-110" />
                        {/* 已选数量直接写在按钮上：用户不用展开就知道有几个 */}
                        {hasFiles && (
                            <span className="text-xs tabular-nums">
                                {items.length}
                            </span>
                        )}
                        <input
                            id="folderup"
                            type="file"
                            multiple
                            accept={ACCEPT_ATTR}
                            className="hidden"
                            onChange={handleUploadFiles}
                        />
                    </label>

                    <ChatSettingsPanel
                        className="md:hidden"
                        permitNetWork={permitNetWork}
                        onNetWorkChange={setPermitNetWork}
                        thinkLevel={thinkLevel}
                        onThinkLevelChange={setThinkLevel}
                        isAgented={isAgented}
                        onAgentChange={setIsAgented}
                    />
                </div>

                {/* 中：AI设置 */}
                <div className="hidden flex-1 md:flex justify-between items-center lg:px-2 transition-short">
                    {/* 联网搜索 */}
                    <div
                        onClick={() => setPermitNetWork(!permitNetWork)}
                        className="group px-2 py-1.5 flex-center gap-2 rounded-lg cursor-pointer
                        transition-short text-fg-subtle hover:bg-surface-3 hover:text-fg"
                    >
                        {permitNetWork ? (
                            <GlobeCheck className="w-4.5 h-4.5 text-accent"></GlobeCheck>
                        ) : (
                            <GlobeX className="w-4.5 h-4.5 "></GlobeX>
                        )}
                    </div>

                    <ThinkLevelSelect
                        value={thinkLevel}
                        onChange={setThinkLevel}
                        returnFocusRef={textareaRef}
                    />
                    {/* 开启agent模式 */}
                    <div
                        title={`${isAgented ? "关闭" : "开启"} Agent模式`}
                        onClick={() =>
                            setIsAgented(AGENT_MODEL[isAgented] ? 0 : 1)
                        }
                        className={`w-fit flex-center items-center justify-center
                                group  gap-2  pl-3 pr-4 py-1.5 rounded-lg
                                  cursor-pointer
                                ${AGENT_MODEL[isAgented] ? "text-blue-50  bg-accent" : " hover:bg-surface-3 text-fg-muted"} `}
                    >
                        <Sparkle
                            className={`w-4.5 h-4.5 transition-short ${AGENT_MODEL[isAgented] ? "" : "group-hover:text-accent"}`}
                        ></Sparkle>
                        <span
                            className={` ${AGENT_MODEL[isAgented] ? "" : "group-hover:scale-110 group-hover:text-fg-subtle"} transition-short`}
                        >
                            Agent
                        </span>
                    </div>
                </div>
                {/* 右：模型选择 + 发送/停止 */}
                <div className="flex items-center gap-2">
                    <ModelSelect
                        providers={visibleProviders}
                        value={model}
                        onChange={setModel}
                        returnFocusRef={textareaRef}
                    />

                    {isLoading ? (
                        <button
                            type="button"
                            onClick={onAbort}
                            title="停止生成"
                            aria-label="停止生成"
                            className="flex-center w-9 h-9 rounded-full
                                       bg-surface-3 text-fg cursor-pointer transition-short
                                       hover:bg-danger hover:text-on-accent"
                        >
                            <Square className="w-4 h-4 fill-current" />
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={onSubmit}
                            disabled={!canSubmit}
                            title="发送"
                            aria-label="发送"
                            className="flex-center w-9 h-9 rounded-full
                                       bg-accent text-on-accent transition-short
                                       disabled:cursor-not-allowed disabled:opacity-40
                                       enabled:cursor-pointer enabled:hover:bg-accent-hover
                                       enabled:active:scale-90"
                        >
                            <ArrowUp className="w-4.5 h-4.5" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
