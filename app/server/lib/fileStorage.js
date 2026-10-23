import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

export const UPLOAD_ROOT =
    process.env.UPLOAD_DIR ?? path.join(process.cwd(), "var", "uploads");

export function buildStorageKey(userId, ext) {
    const now = new Date();
    const year = String(now.getFullYear());

    const month = String(now.getMonth() + 1).padStart(2, "0");

    const name = ext ? `${crypto.randomUUID()}.${ext}` : crypto.randomUUID();

    return `${userId}/${year}/${month}/${name}`;
}

export function resolveStoragePath(storageKey) {
    if (typeof storageKey !== "string" || storageKey === "") {
        throw new Error("storageKey 不能为空");
    }

    const normalized = storageKey.split("/").join(path.sep);

    const full = path.resolve(UPLOAD_ROOT, normalized);

    if (!full.startsWith(UPLOAD_ROOT + path.sep)) {
        throw new Error(`storageKey 越界: ${storageKey}`);
    }
    return full;
}

export async function saveFile(storageKey, buffer) {
    const full = resolveStoragePath(storageKey);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, buffer);
    return full;
}

export async function readFile(storageKey) {
    return await fs.readFile(resolveStoragePath(storageKey));
}

export async function removeFile(storageKey) {
    try {
        await fs.unlink(resolveStoragePath(storageKey));
        return true;
    } catch (err) {
        if (err?.code === "ENOENT") return false;
        throw err;
    }
}

export async function removeFiles(storageKeys = []) {
    const results = await Promise.allSettled(
        storageKeys.map((key) => removeFile(key)),
    );
    const failed = results.filter((r) => r.status === "rejected");
    if (failed.length > 0) {
        // 只记日志不抛：磁盘没删干净不该让用户的删除操作失败，
        // 用户要的是"这条消息从我眼前消失"，那件事已经做到了。
        console.error(
            "[fileStorage] 部分附件文件删除失败（数据库已删，磁盘残留）",
            failed.map((f) => f.reason?.message),
        );
    }
    return results.length - failed.length;
}
