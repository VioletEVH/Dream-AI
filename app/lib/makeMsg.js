import { SESSION_STATUS, ROLE } from "../shared/index.js";
export const makeMsg = (
    role,
    content,
    groupId,
    model = "",
    attachments = [],
) => ({
    id: crypto.randomUUID(),
    groupId,
    role,
    content,
    model,
    attachments,
    // user 消息一发出就算成功；assistant 消息要等流结束才置 1
    status:
        role === ROLE.USER ? SESSION_STATUS.SUCCESS : SESSION_STATUS.ABORTED,
    // 用 ISO 字符串，和 MySQL DATETIME 取出来的形状一致（以前是时间戳数字）
    createdAt: new Date().toISOString(),
});
