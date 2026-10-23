// ========== <!-->  消息气泡组件  <--!> ==========
import { Trash, RefreshCw, Copy, Loader } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { ROLE } from "../shared/index.js";
import { CodeBlock, MessageAttachments } from "./index.js";

const REMARK_PLUGINS = [remarkGfm];

const REHYPE_PLUGINS = [
    [rehypeHighlight, { detect: false, ignoreMissing: true }],
];

function hastToText(node) {
    if (!node) return "";
    if (node.type === "text") return node.value;
    if (!Array.isArray(node.children)) return "";
    // 递归拼接。代码块的嵌套最多两三层，不用担心栈深度
    return node.children.map(hastToText).join("");
}

function langOf(codeNode) {
    const list = codeNode?.properties?.className;
    if (!Array.isArray(list)) return "";
    const hit = list.find(
        (c) => typeof c === "string" && c.startsWith("language-"),
    );
    return hit ? hit.slice("language-".length) : "";
}

// 把用户输入切成片段
function splitFencedCode(src) {
    // 快路径：没有围栏就一片到底。绝大多数用户消息走这条。
    if (!src.includes("```")) return [{ type: "text", value: src }];

    const parts = [];
    let buf = []; // 当前正在累积的行
    let inCode = false;

    const flush = (type) => {
        const joined = buf.join("\n");
        buf = [];
        if (type === "code") {
            parts.push({ type, value: joined });
            return;
        }

        const text = joined.replace(/^\n+|\n+$/g, "");
        if (text !== "") parts.push({ type, value: text });
    };

    const isFence = (line) => /^ {0,3}```/.test(line);

    for (const line of src.split("\n")) {
        if (!isFence(line)) {
            buf.push(line);
        } else if (inCode) {
            buf.push(line); // 结尾的 ``` 要留着，Markdown 才认得这是闭合的围栏
            flush("code");
            inCode = false;
        } else {
            flush("text"); // 先把围栏之前的文字收走
            inCode = true;
            buf.push(line);
        }
    }

    flush(inCode ? "code" : "text");
    return parts;
}

const MD_COMPONENTS = {
    pre({ children, node }) {
        // node 是 hast 里的 <pre> 节点（react-markdown 开了 passNode）
        const codeNode = node?.children?.find((c) => c.type === "element");

        return (
            <CodeBlock
                language={langOf(codeNode)}
                rawCode={hastToText(codeNode).replace(/\n$/, "")}
            >
                {children}
            </CodeBlock>
        );
    },
};

function MarkdownBody({ children }) {
    return (
        <div className="prose markdown-body max-w-none w-full min-w-0">
            {/* 三个配置都是模块级常量，见文件顶部那段注释 ——
             * 流式渲染下不能每次重建。 */}
            <ReactMarkdown
                remarkPlugins={REMARK_PLUGINS}
                rehypePlugins={REHYPE_PLUGINS}
                components={MD_COMPONENTS}
            >
                {children}
            </ReactMarkdown>
        </div>
    );
}

function UserContent({ content }) {
    return splitFencedCode(content).map((part, i) =>
        part.type === "code" ? (
            <MarkdownBody key={i}>{part.value}</MarkdownBody>
        ) : (
            <p
                key={i}
                className="w-full leading-relaxed tracking-normal whitespace-pre-wrap"
            >
                {part.value}
            </p>
        ),
    );
}

// export const MessageBubble = React.memo(function MessageBubble({ ... }) { ... });
export function MessageBubble({
    content,
    isLoadingBubbleShowed,
    role,
    attachments = [],
    onDelete,
    onRetry,
    onCopy,
}) {
    const isUser = role === ROLE.USER;

    // 有内容才渲染文字区（assistant 刚创建时 content 是 ""，这是合法值）
    const hasContent = content !== "";

    const bubbleFunctionConfig = [
        { id: "bubble-trash", icon: Trash, onClicked: onDelete },
        { id: "bubble-retry", icon: RefreshCw, onClicked: onRetry },
        { id: "bubble-copy", icon: Copy, onClicked: onCopy },
    ];

    return (
        <div
            className={`group relative w-full min-w-0
                flex flex-col justify-center gap-2
                text-[15px] text-fg wrap-break-word
                ${
                    isUser
                        ? "px-4 py-2.5 rounded-2xl bg-surface-2"
                        : "px-0 py-0"
                }`}
        >
            {/* 加载占位气泡 */}
            {isLoadingBubbleShowed && (
                <div className="h-full flex justify-start items-center pl-4 py-1">
                    <Loader className="response-loading" />
                </div>
            )}

            <MessageAttachments attachments={attachments} />

            {hasContent &&
                (isUser ? (
                    // 用户消息：纯文本为主，只有围栏代码块走 Markdown。
                    // 理由见上面 splitFencedCode 那段注释。
                    <UserContent content={content} />
                ) : (
                    /* AI 消息整条交给 Markdown 渲染。
                     * 它会自己产出 <p>/<ul>/<pre>，所以外层必须是 <div>
                     * （MarkdownBody 内部就是 div，四个 className 的理由
                     *   写在它的定义处）。
                     * 这里不需要 whitespace-pre-wrap —— Markdown 自己处理换行，
                     * 加上反而会让代码块多出空行。 */
                    <MarkdownBody>{content}</MarkdownBody>
                ))}

            {!isLoadingBubbleShowed && (
                <div
                    className={`absolute top-full pt-1 flex items-center
                    ${isUser ? "right-0" : "left-0"}`}
                >
                    {bubbleFunctionConfig?.map(
                        ({ id, icon: Icon, onClicked }) => (
                            <div
                                key={id}
                                className="group/menu px-1.5 py-0.5 cursor-pointer"
                                onClick={onClicked}
                            >
                                <Icon
                                    className="w-4 h-4 text-fg-subtle cursor-pointer
                                       transition-short
                                       group-hover/menu:scale-115 group-hover/menu:text-danger"
                                ></Icon>
                            </div>
                        ),
                    )}
                </div>
            )}
        </div>
    );
}
