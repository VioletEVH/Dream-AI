// ========== 导入工具文件 ==========
import { API } from "../shared/index.js";
import { messages, toApiError, toNetworkError } from "../lib/index.js";

// ========== 初始化获取对话数据 =========
export async function initialSessions() {
    return await executeRequest(API.INITIAL);
}

// ========== 获取对话记录 ==========
export async function getSessionsRecord() {
    return await executeRequest(API.SESSIONS_RECORD);
}

// ========== 获取全部对话 ==========
export async function getSessions(sessionId) {
    // encodeURIComponent：id 里出现 & 或 = 会把 URL 截断
    const url = sessionId
        ? `${API.CHAT}?sessionId=${encodeURIComponent(sessionId)}`
        : API.CHAT;
    return await executeRequest(url, {});
}

// ========== 获取对话历史 ==========
export async function getSessionsHistory({ page, limit, keyword, sort }) {
    const query = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sort,
    });
    if (keyword) query.set("keyword", keyword);

    return await executeRequest(`${API.SESSIONS_HISTORY}?${query}`);
}

// ========== 更新对话记录的最新访问时间 ==========
export async function updateSessionsRecordTime(sessionId) {
    return await executeRequest(API.SESSIONS_RECORD, {
        method: "POST",
        body: { sessionId },
    });
}
// ========== 删除对话记录 ==========
export async function deleteSessionsRecord({ sessionId, signal } = {}) {
    return await executeRequest(API.SESSIONS_RECORD, {
        method: "DELETE",
        body: { sessionId },
        signal,
    });
}
// ========== 删除某一轮对话 ==========
export async function deleteGroupSession(
    groupId,
    sessionId,
    retired = false,
    model,
    signal,
) {
    return await executeRequest(API.CHAT, {
        method: "DELETE",
        body: { sessionId, groupId, retired, model },
        signal,
    });
}

// ========== 登录 ==========
/* ★ `= {}` 不是装饰，是解构参数对象的前提：
 *   没有它，`login()` 这样无参调用会抛
 *   "Cannot destructure property 'signal' of 'undefined'"。
 *   规则一句话：**要解构参数对象，就得保证调用方一定传对象，否则写 `= {}`。**
 *   （logout 原来写成 `logout({ signal })` 而 MainLayoutShell 里是 `logout()`，
 *     抛的就是这个错，被 execute 的 catch 吞成了 success:false。） */
export async function login({ body, signal } = {}) {
    return executeRequest(API.LOGIN, { method: "POST", body, signal });
}

// ========== 退出登录 ==========
/* 只有 signal 一个参数，就裸着收 —— 没有第二个参数要配对，
 * 包成对象纯属多造一种形状。 */
export async function logout(signal) {
    return executeRequest(API.LOGOUT, { method: "POST", signal });
}

// ========== 上传头像 ==========
export async function uploadUserAvatar(file) {
    return await executeFileRequest(API.AVATAR, file);
}

// ========== 获取积分数据 ==========
export async function getScoreData(days) {
    const query = days ? `?days=${days}` : "";
    return await executeRequest(`${API.SCORE}${query}`);
}
export async function getScoreHistory(page, limit) {
    return await executeRequest(`${API.SCORE_LOG}?page=${page}&limit=${limit}`);
}
// ========== 工具函数 ==========
// 请求执行器
/* ★ signal 放进 config，不再是第三个参数。
 *   理由：signal 和 method / body 一样，都是"这次请求怎么发"的一部分，
 *   它们本来就该待在同一个袋子里。独占一个参数位的代价是整条链上
 *   多一种形状要记，而这一轮的 bug 全部来自形状不一致。
 *   signal 是 undefined 时 fetch 当它不存在，所以不传的调用点一字不用改。 */
export async function executeRequest(url, config = {}) {
    let res;
    try {
        try {
            const method = config?.method ?? "GET";
            res = await fetch(url, {
                method: method,
                headers: {
                    "Content-Type": "application/json",
                    credentials: "include",
                },
                body:
                    method === "GET"
                        ? null
                        : JSON.stringify(config?.body ?? {}),
                signal: config?.signal,
            });
        } catch (err) {
            // 网络问题
            throw await toNetworkError(err);
        }

        // 状态判断
        if (!res.ok) {
            throw await toApiError(res);
        }

        // 解析数据
        const analysis = await res.json();

        // 返回数据
        return analysis;
    } catch (err) {
        console.error("[api]", url, err.code, err.cause ?? err);

        return { success: false, code: err.code, message: err.message };
    }
}

// 上传文件执行器
export async function executeFileRequest(url, file) {
    let res;
    try {
        // 创建文件
        if (!file) return { success: false, message: "文件未确认上传" };
        const formData = new FormData();
        formData.append("avatar", file);

        // 请求路由
        try {
            res = await fetch(url, {
                method: "POST",
                body: formData,
            });
        } catch (err) {
            // 捕获网络问题
            throw toNetworkError(err);
        }
        // 捕获HTTP状态错误
        if (!res.ok) {
            throw toApiError(res);
        }
        const analysis = await res.json();
        return analysis;
    } catch (err) {
        console.error("app/lib/storage: 上传文件请求遇到问题", err);
        return { success: false, message: err.message, code: err.code };
    }
}
