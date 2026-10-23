"use client";
import { FileText, Download } from "lucide-react";
import { API, ATTACHMENT_KIND, formatBytes } from "../shared/index.js";

export function MessageAttachments({ attachments = [] }) {
    if (attachments.length === 0) return null;

    const images = attachments.filter((a) => a.kind === ATTACHMENT_KIND.IMAGE);
    const files = attachments.filter((a) => a.kind !== ATTACHMENT_KIND.IMAGE);

    return (
        <div className="w-full flex flex-col gap-2">
            {/* ---- 图片 ---- */}
            {images.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {images.map((att) => (
                        <a
                            key={att.id}
                            href={API.FILE_ITEM(att.id)}
                            target="_blank"
                            rel="noreferrer"
                            title={`${att.name}（${formatBytes(att.size)}）`}
                            className="block rounded-lg overflow-hidden card-ring
                                       transition-short hover:opacity-90"
                        >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={API.FILE_ITEM(att.id)}
                                alt={att.name}
                                loading="lazy"
                                className="max-h-64 max-w-full object-contain bg-surface-3"
                            />
                        </a>
                    ))}
                </div>
            )}

            {/* ---- 非图片文件 ---- */}
            {files.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {files.map((att) => (
                        <a
                            key={att.id}
                            href={API.FILE_ITEM(att.id)}
                            title={att.name}
                            className="group max-w-52 flex items-center gap-2
                                       px-2.5 py-1.5 rounded-lg text-sm
                                       bg-surface-3 text-fg transition-short
                                       hover:bg-surface"
                        >
                            <FileText className="w-4 h-4 shrink-0 text-fg-subtle" />
                            <span className="min-w-0 truncate">{att.name}</span>
                            <span className="shrink-0 text-xs text-fg-subtle tabular-nums">
                                {formatBytes(att.size)}
                            </span>
                            <Download
                                className="w-3.5 h-3.5 shrink-0 text-fg-faint
                                           transition-short group-hover:text-fg"
                            />
                        </a>
                    ))}
                </div>
            )}
        </div>
    );
}
