"use client";
import { useEffect, useState } from "react";
import { FileText, ImagePlus, RotateCw, X, Check } from "lucide-react";
import { ATTACHMENT_KIND, formatBytes } from "../shared/index.js";

export function UploadFolder({ item, onRemove, onRetry }) {
    const isImage = item?.kind === ATTACHMENT_KIND.IMAGE;

    const raw = item?.name ?? "";
    const dot = raw.lastIndexOf(".");
    const base = (dot > 0 ? raw.slice(0, dot) : raw)
        .trim()
        .replace(/\s+/g, " ");
    const ext = dot > 0 ? raw.slice(dot + 1) : "";
    const label = ext ? `${base}.${ext}` : base || "未命名文件";

    // 本地预览图。只有图片才生成。
    const previewUrl = useObjectUrl(isImage ? item?.file : null);

    const isUploading = item?.status === "uploading";
    const isError = item?.status === "error";

    return (
        <div
            title={isError ? `${raw}：${item.error}` : raw}
            className={`relative max-w-52 flex items-center gap-2
                        px-2.5 py-1.5 rounded-lg text-sm overflow-hidden
                        ${isError ? "bg-danger-soft text-danger" : "bg-raised text-raised-fg"}`}
        >
            {/* ---- 进度条 ----*/}
            {isUploading && (
                <div
                    style={{ width: `${item.progress}%` }}
                    className="absolute left-0 top-0 h-full bg-accent/25
                               pointer-events-none transition-short"
                />
            )}

            {/* ---- 图标 / 缩略图 ---- */}
            {isImage && previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={previewUrl}
                    alt=""
                    className="w-5 h-5 shrink-0 rounded object-cover"
                />
            ) : isImage ? (
                <ImagePlus className="w-4 h-4 shrink-0" />
            ) : (
                <FileText className="w-4 h-4 shrink-0" />
            )}

            {/* ---- 文件名 ---- */}
            <span className="relative min-w-0 truncate">{label}</span>

            {/* ---- 大小 ---- */}
            {!isError && (
                <span className="relative shrink-0 text-xs text-fg-subtle tabular-nums">
                    {isUploading ? `${item.progress}%` : formatBytes(item.size)}
                </span>
            )}

            {/* ---- 状态图标 ---- */}
            {item?.status === "done" && (
                <Check className="relative w-3.5 h-3.5 shrink-0 text-success" />
            )}
            {isError && (
                <RotateCw
                    onClick={onRetry}
                    role="button"
                    aria-label="重新上传"
                    className="relative w-3.5 h-3.5 shrink-0 cursor-pointer
                               transition-short hover:scale-110"
                />
            )}

            <X
                onClick={onRemove}
                role="button"
                aria-label="移除附件"
                className="relative w-4 h-4 shrink-0 cursor-pointer transition-short
                           hover:scale-110 hover:text-danger"
            />
        </div>
    );
}

function useObjectUrl(file) {
    const [url] = useState(() => (file ? URL.createObjectURL(file) : null));

    useEffect(() => {
        if (!url) return;
        return () => URL.revokeObjectURL(url);
    }, [url]);

    return url;
}
