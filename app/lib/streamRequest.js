import {
    toApiError,
    toNetworkError,
    createApiError,
    isApiError,
} from "./apiError.js";
import { API, CODES } from "../shared/index.js";
export const streamRequest = async (
    body,
    { signal, onDelta, onAgent = () => {} },
) => {
    let res;
    try {
        res = await fetch(API.CHAT, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal,
        });
    } catch (err) {
        // fetch 只在传输失败时才 reject：断网、DNS、CORS、超时、用户中断
        throw toNetworkError(err);
    }

    if (!res.ok) {
        throw await toApiError(res);
    }

    // 流式响应必须有 body。没有说明被中间层（网关/代理）改写过
    if (!res.body) {
        throw createApiError({
            code: CODES.STREAM_FAILED,
            message: "响应异常，请重试",
            status: res.status,
        });
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf8");

    let buffer = "";
    let content = "";

    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });

            // SSE 以空行分隔事件；一次 read 可能拿到多个事件，也可能只拿到半个
            const parts = buffer.split("\n\n");

            // 最后一段永远可能残缺，留到下一轮再拼
            buffer = parts.pop() ?? "";

            for (const part of parts) {
                const lines = part.split("\n");

                const isError = lines.some((l) => l.trim() === "event: error");

                const dataLine = lines.find((l) => l.startsWith("data:"));
                if (!dataLine) continue;

                const agentStep = lines.find((l) =>
                    l.startsWith("event: agent_step"),
                );

                const agentAwaiting = lines.find((l) =>
                    l.startsWith("event: agent_step_awaiting"),
                );

                const json = dataLine.slice(5).trim();

                // SSE 结束标志
                if (json === "[DONE]") {
                    // return 才能真正结束（break 只跳出 for，while 还在转）
                    return { content };
                }

                if (isError) {
                    // 后端塞进流里的是 { code, message }，不需要兜底猜测
                    const parsed = safeParse(json);
                    throw createApiError({
                        code: parsed?.code ?? CODES.STREAM_FAILED,
                        message: parsed?.message ?? "生成中断，请重试",
                    });
                }

                const parsed = safeParse(json);
                if (!parsed) {
                    // 单个 chunk 坏了就跳过，不要让整段回复失败。
                    // 用 warn 而不是 error：这是可容忍的，不是故障。
                    console.warn("[stream] 跳过无法解析的数据", json);
                    continue;
                }

                if (agentStep) {
                    onAgent(parsed, false);
                }
                if (agentAwaiting) {
                    onAgent(parsed, true);
                }

                // 可选链要一路带到底：choices 是空数组时 [0] 是 undefined，
                // 再用 .delta 就会 TypeError。
                const delta = parsed.choices?.[0]?.delta?.content;
                if (delta) {
                    content += delta;
                    onDelta?.(delta);
                }
            }
        }
    } catch (err) {
        // 已经收窄过的（event: error 那条、用户中断）原样放过
        if (isApiError(err)) throw err;

        if (err?.name === "AbortError") {
            const aborted = createApiError({
                code: CODES.STREAM_ABORTED,
                message: "已中断生成",
                cause: err,
            });
            // 已经显示出来的那部分文字，交给调用方去对齐本地 state
            aborted.partial = content;
            throw aborted;
        }

        const broken = createApiError({
            code: CODES.STREAM_FAILED,
            message: "生成中断，请重试",
            cause: err,
        });
        broken.partial = content;
        throw broken;
    } finally {
        try {
            await reader.cancel();
        } catch {}
    }

    return { content };
};

function safeParse(text) {
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
}
