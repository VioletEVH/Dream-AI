// ========== <!-->  代码块外壳组件  <--!> ==========
"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, WrapText } from "lucide-react";

const LANG_EXT = {
    javascript: "js",
    js: "js",
    jsx: "jsx",
    typescript: "ts",
    ts: "ts",
    tsx: "tsx",
    python: "py",
    py: "py",
    ruby: "rb",
    golang: "go",
    go: "go",
    rust: "rs",
    rs: "rs",
    java: "java",
    kotlin: "kt",
    swift: "swift",
    c: "c",
    cpp: "cpp",
    "c++": "cpp",
    csharp: "cs",
    "c#": "cs",
    php: "php",
    bash: "sh",
    shell: "sh",
    sh: "sh",
    zsh: "sh",
    powershell: "ps1",
    sql: "sql",
    json: "json",
    yaml: "yml",
    yml: "yml",
    toml: "toml",
    html: "html",
    xml: "xml",
    css: "css",
    scss: "scss",
    markdown: "md",
    md: "md",
    dockerfile: "Dockerfile",
    ini: "ini",
    diff: "diff",
    plaintext: "txt",
    text: "txt",
};

function extOf(language) {
    const key = String(language || "").toLowerCase();
    return LANG_EXT[key] || "txt";
}

export function CodeBlock({ language, rawCode = "", children }) {
    const [copied, setCopied] = useState(false);
    const [wrap, setWrap] = useState(false);

    const copyTimer = useRef(null);
    const revokeTimer = useRef(null);

    /* 卸载时清掉两个定时器。
     * 依赖数组是空的 —— 只在卸载时跑一次清理。 */
    useEffect(
        () => () => {
            clearTimeout(copyTimer.current);
            clearTimeout(revokeTimer.current);
        },
        [],
    );

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(rawCode);
        } catch {
            return;
        }
        setCopied(true);
        clearTimeout(copyTimer.current); // 见上面 ref 那段注释的 ②
        copyTimer.current = setTimeout(() => setCopied(false), 1600);
    };

    const handleDownload = () => {
        const url = URL.createObjectURL(
            // 带上 charset，否则中文注释在某些编辑器里会打开成乱码
            new Blob([rawCode], { type: "text/plain;charset=utf-8" }),
        );
        const a = document.createElement("a");
        a.href = url;
        a.download = `snippet.${extOf(language)}`;

        document.body.appendChild(a);
        a.click();
        a.remove();

        clearTimeout(revokeTimer.current);
        revokeTimer.current = setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    return (
        <div className="code-block">
            <div className="code-block-bar">
                <span className="code-block-lang">{language || "text"}</span>

                <div className="code-block-actions">
                    <button
                        type="button"
                        onClick={() => setWrap((v) => !v)}
                        aria-pressed={wrap}
                        aria-label={wrap ? "关闭自动换行" : "开启自动换行"}
                        title={wrap ? "关闭自动换行" : "开启自动换行"}
                        className="code-block-btn"
                    >
                        <WrapText size={14} />
                    </button>

                    <button
                        type="button"
                        onClick={handleCopy}
                        data-done={copied ? "true" : "false"}
                        aria-label={copied ? "已复制" : "复制代码"}
                        title={copied ? "已复制" : "复制代码"}
                        className="code-block-btn"
                    >
                        {copied ? <Check size={14} /> : <Copy size={14} />}
                    </button>

                    <button
                        type="button"
                        onClick={handleDownload}
                        aria-label="下载代码"
                        title={`下载为 .${extOf(language)}`}
                        className="code-block-btn"
                    >
                        <Download size={14} />
                    </button>
                </div>
            </div>

            <pre data-wrap={wrap ? "true" : "false"}>{children}</pre>
        </div>
    );
}
