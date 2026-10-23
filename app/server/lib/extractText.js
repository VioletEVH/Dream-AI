
import { UPLOAD_LIMITS } from "../../shared/index.js";


export function extractText(buffer) {

    let text = new TextDecoder("utf-8").decode(buffer);

    const badChars = (text.match(/�/g) ?? []).length;
    if (text.length > 0 && badChars / text.length > 0.05) {
        return {
            text: "",
            truncated: false,
            error: "文件编码不是 UTF-8（常见于 Windows 记事本保存的 ANSI/GBK 文本），请用 VS Code 另存为 UTF-8 后重新上传",
        };
    }
    text = text.replace(/\u0000/g, "");


    text = text.replace(/\r\n?/g, "\n");


    const limit = UPLOAD_LIMITS.MAX_TEXT_CHARS;
    if (text.length > limit) {
        return {
            text: text.slice(0, limit),
            truncated: true,
        };
    }

    return { text, truncated: false };
}

export function renderTextAttachment({ name, text, truncated }) {
    const head = `<用户上传的文件 name="${sanitizeName(name)}"${truncated ? ' truncated="true"' : ""}>`;
    const tail = `</用户上传的文件>`;
    const note = truncated
        ? `\n（注意：文件过长，以上只是前 ${UPLOAD_LIMITS.MAX_TEXT_CHARS} 个字符）`
        : "";
    return `${head}\n${text}${note}\n${tail}`;
}


function sanitizeName(name = "") {
    return String(name).replace(/[<>"]/g, "").slice(0, 100);
}

