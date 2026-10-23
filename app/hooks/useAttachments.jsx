"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { uploadAttachment, removeAttachment } from "../lib/uploadAttachment.js";
import {
    classifyFile,
    UPLOAD_LIMITS,
    ATTACHMENT_KIND,
} from "../shared/index.js";

export function useAttachments({ onNotice } = {}) {
    const [items, setItemsState] = useState([]);

    const itemsRef = useRef([]);
    const commit = useCallback((next) => {
        itemsRef.current = next;
        setItemsState(next);
    }, []);

    const controllersRef = useRef(new Map());

    const patch = useCallback(
        (localId, changes) => {
            commit(
                itemsRef.current.map((it) =>
                    it.localId === localId ? { ...it, ...changes } : it,
                ),
            );
        },
        [commit],
    );

    const startUpload = useCallback(
        async (item) => {
            const controller = new AbortController();
            controllersRef.current.set(item.localId, controller);

            const res = await uploadAttachment(item.file, {
                signal: controller.signal,
                onProgress: (percent) =>
                    patch(item.localId, { progress: percent }),
            });

            controllersRef.current.delete(item.localId);

            const stillThere = itemsRef.current.some(
                (it) => it.localId === item.localId,
            );
            if (!stillThere) {
                if (res.success && res.data?.id) {
                    void removeAttachment(res.data.id);
                }
                return;
            }

            if (!res.success) {
                patch(item.localId, {
                    status: "error",
                    error: res.message ?? "上传失败",
                });

                onNotice?.({
                    visible: true,
                    message: `${item.name}：${res.message ?? "上传失败"}`,
                    success: false,
                });
                return;
            }

            patch(item.localId, {
                status: "done",
                progress: 100,
                serverId: res.data.id,

                meta: res.data,
                error: null,
            });
        },
        [patch, onNotice],
    );

    const addFiles = useCallback(
        (fileList) => {
            const incoming = Array.from(fileList ?? []);
            if (incoming.length === 0) return;

            const current = itemsRef.current;
            const room = UPLOAD_LIMITS.MAX_FILES_PER_MESSAGE - current.length;

            if (room <= 0) {
                onNotice?.({
                    visible: true,
                    message: `最多只能带 ${UPLOAD_LIMITS.MAX_FILES_PER_MESSAGE} 个附件`,
                    success: false,
                });
                return;
            }

            const accepted = [];
            const rejected = [];

            for (const file of incoming.slice(0, room)) {
                const verdict = classifyFile(file);
                if (!verdict.ok) {
                    rejected.push(`${file.name}：${verdict.message}`);
                    continue;
                }
                accepted.push({
                    localId: crypto.randomUUID(),
                    file,
                    name: file.name,
                    size: file.size,
                    kind: verdict.kind,
                    status: "uploading",
                    progress: 0,
                    serverId: null,
                    meta: null, // 上传成功后由服务端返回填上
                    error: null,
                });
            }

            if (incoming.length > room) {
                rejected.push(
                    `另有 ${incoming.length - room} 个文件超出数量上限，未添加`,
                );
            }

            if (rejected.length > 0) {
                onNotice?.({
                    visible: true,
                    // 只显示前两条：弹窗里堆十行错误没人看
                    message: rejected.slice(0, 2).join("；"),
                    success: false,
                });
            }

            if (accepted.length === 0) return;

            commit([...current, ...accepted]);

            accepted.forEach((item) => void startUpload(item));
        },
        [commit, onNotice, startUpload],
    );

    const removeItem = useCallback(
        (localId) => {
            const target = itemsRef.current.find(
                (it) => it.localId === localId,
            );

            commit(itemsRef.current.filter((it) => it.localId !== localId));

            const controller = controllersRef.current.get(localId);
            if (controller) {
                controller.abort();
                controllersRef.current.delete(localId);
            }

            if (target?.serverId) void removeAttachment(target.serverId);
        },
        [commit],
    );

    const clearAll = useCallback(() => {
        for (const item of itemsRef.current) {
            controllersRef.current.get(item.localId)?.abort();
            if (item.serverId) void removeAttachment(item.serverId);
        }
        controllersRef.current.clear();
        commit([]);
    }, [commit]);

    // 消息发送成功之后调用：清空列表，但不要删服务端的文件

    const consumeAll = useCallback(() => {
        controllersRef.current.clear();
        commit([]);
    }, [commit]);

    // 重传失败的那一项
    const retryItem = useCallback(
        (localId) => {
            const target = itemsRef.current.find(
                (it) => it.localId === localId,
            );
            if (!target || target.status !== "error") return;
            patch(localId, { status: "uploading", progress: 0, error: null });
            void startUpload({ ...target, status: "uploading" });
        },
        [patch, startUpload],
    );

    // 组件卸载时取消所有在途上传。

    useEffect(() => {
        const controllers = controllersRef.current;
        return () => {
            for (const controller of controllers.values()) controller.abort();
            controllers.clear();
        };
    }, []);

    const isUploading = items.some((it) => it.status === "uploading");
    const hasError = items.some((it) => it.status === "error");
    const readyIds = items
        .filter((it) => it.status === "done" && it.serverId)
        .map((it) => it.serverId);
    const hasImage = items.some((it) => it.kind === ATTACHMENT_KIND.IMAGE);

    return {
        items,
        addFiles,
        removeItem,
        retryItem,
        clearAll,
        consumeAll,
        isUploading,
        hasError,
        readyIds,
        hasImage,
    };
}
