import { CODES } from "./codes.js";

export const ATTACHMENT_KIND = {
    IMAGE: "image",
    TEXT: "text",
};

export const IMAGE_TYPES = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
};

export const TEXT_TYPES = {
    "text/plain": "txt",
    "text/markdown": "md",
    "text/x-markdown": "md",
    "text/csv": "csv",
    "application/json": "json",
};

export const TEXT_EXTENSIONS = new Set([
    "txt",
    "md",
    "markdown",
    "csv",
    "json",
    "log",
    "yml",
    "yaml",
    "xml",
    "html",
    "css",
    "js",
    "jsx",
    "mjs",
    "cjs",
    "ts",
    "tsx",
    "py",
    "java",
    "go",
    "rs",
    "c",
    "h",
    "cpp",
    "sql",
    "sh",
    "env",
]);

export const UPLOAD_LIMITS = {
    MAX_FILES_PER_MESSAGE: 5,
    MAX_IMAGE_BYTES: 5 * 1024 * 1024,
    MAX_TEXT_BYTES: 1 * 1024 * 1024,
    MAX_TEXT_CHARS: 20000,
    MAX_IMAGES_PER_REQUEST: 5,
};

if (
    UPLOAD_LIMITS.MAX_IMAGES_PER_REQUEST < UPLOAD_LIMITS.MAX_FILES_PER_MESSAGE
) {
    throw new Error(
        "UPLOAD_LIMITS 配置错误：MAX_IMAGES_PER_REQUEST 不能小于 MAX_FILES_PER_MESSAGE",
    );
}

export const ACCEPT_ATTR = [
    ...Object.keys(IMAGE_TYPES),
    ...Object.keys(TEXT_TYPES),
    ...[...TEXT_EXTENSIONS].map((e) => `.${e}`),
].join(",");

export function extensionOf(filename = "") {
    const dot = filename.lastIndexOf(".");

    if (dot <= 0) return "";
    return filename.slice(dot + 1).toLowerCase();
}

export function classifyFile(file) {
    if (!file || typeof file.name !== "string") {
        return {
            ok: false,
            code: CODES.DATA_REQUIRED,
            message: "没有收到文件",
        };
    }

    const ext = extensionOf(file.name);
    const mime = (file.type || "").toLowerCase();

    if (Object.hasOwn(IMAGE_TYPES, mime)) {
        if (file.size > UPLOAD_LIMITS.MAX_IMAGE_BYTES) {
            return {
                ok: false,
                code: CODES.FILE_TOO_LARGE,
                message: `图片不能超过 ${formatBytes(UPLOAD_LIMITS.MAX_IMAGE_BYTES)}`,
            };
        }
        return {
            ok: true,
            kind: ATTACHMENT_KIND.IMAGE,
            ext: IMAGE_TYPES[mime],
        };
    }

    const isText = Object.hasOwn(TEXT_TYPES, mime) || TEXT_EXTENSIONS.has(ext);
    if (isText) {
        if (file.size > UPLOAD_LIMITS.MAX_TEXT_BYTES) {
            return {
                ok: false,
                code: CODES.FILE_TOO_LARGE,
                message: `文本文件不能超过 ${formatBytes(UPLOAD_LIMITS.MAX_TEXT_BYTES)}`,
            };
        }

        const safeExt = TEXT_EXTENSIONS.has(ext) ? ext : TEXT_TYPES[mime];
        return {
            ok: true,
            kind: ATTACHMENT_KIND.TEXT,
            ext: safeExt || "txt",
        };
    }

    if (ext === "pdf" || ext === "docx" || ext === "doc") {
        return {
            ok: false,
            code: CODES.INVALID_FILE,
            message: "暂不支持 PDF / Word，可先另存为 .txt 或 .md 再上传",
        };
    }

    return {
        ok: false,
        code: CODES.INVALID_FILE,
        message: `不支持的文件类型${ext ? `（.${ext}）` : ""}，目前支持图片和纯文本文件`,
    };
}

export function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return "—";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
