import {
    searchWeb,
    fetchUrl,
    makeLogger,
    pool,
    safeParse,
    calculateTokens,
    promptTextForEstimate,
    CHARS_PER_TOKEN,
} from "./index.js";
import { AGENT_STATUS } from "../../shared/index.js";
const logger = makeLogger("[agent] 调用工具");
// 工具声明
export const TOOLS = [
    // 搜索
    {
        type: "function",
        function: {
            name: "search_web",
            description:
                "搜索互联网获取最新信息。当用户问到近期新闻、实时数据、最新价格、今年发生的事情、或你不确定的事实时调用。如果是通用知识问题（数学、历史、写作）则不需要调用。",
            parameters: {
                type: "object",
                properties: {
                    query: {
                        type: "string",
                        description: "搜索关键词，中英文皆可",
                    },
                },
                required: ["query"],
            },
        },
    },
    // 抓取网站
    {
        type: "function",
        function: {
            name: "fetch_url",
            description:
                "抓取一个网页的正文内容。当你需要阅读某个具体网址的详细内容时调用，比如搜索结果里的某条链接。不要用它抓需要登录的页面。",
            parameters: {
                type: "object",
                properties: {
                    url: {
                        type: "string",
                        description:
                            "要抓取的完整网址，必须以 http:// 或 https:// 开头",
                    },
                },
                required: ["url"],
            },
        },
    },
];
const TOOL_TABLE = {
    search_web: {
        tool: searchWeb,
        key: "query",
        value: "搜索",
        startEvent: "searching",
        doneEvent: "search_done",
        requestEvent: "search_request",
        isDangered: true,
    },
    fetch_url: {
        tool: fetchUrl,
        key: "url",
        value: "获取",
        startEvent: "fetching",
        doneEvent: "fetch_done",
        requestEvent: "fetch_request",
        isDangered: true,
    },
};
// 最大调用函数次数，防止无限调用
const MAX_TOOL_ROUNDES = 5;

// Agent循环
/**
 *
 * @param {*} messages · 对话历史数据
 * @param {*} endpoint · 厂商派发器{ url: 模型方厂商, apiKey }, 用于请求厂商模型
 * @param {*} modelinfo · 模型详细数据 upstream-提取厂商规定的名字即可
 */
export async function runAgentLoop(
    messages,
    endpoint,
    modelinfo,
    sessionMeta,
    resumeStep,
    // 流控制函数，实现可查的流式协议
    sendEvent = () => {},
) {
    // 记录调用的工具函数，用于定位哪个出现了问题
    const toolsUsed = [];

    let recordRound;
    let continueRound;

    // AI循环调用函数
    // 先查是否存在中断/未完成的agent步骤
    const {
        stepId,
        status,
        tool_call_id,
        tool_name,
        input,
        round: readRound,
    } = resumeStep ?? {};
    const { session_id, user_id, message_id, request_id } = sessionMeta;
    // 续跑
    if (stepId) {
        // 用户拒绝
        if (status === AGENT_STATUS[4]) {
            messages = [
                ...messages,
                {
                    role: "tool",
                    tool_call_id: tool_call_id,
                    content:
                        "用户拒绝了这次调用，请不要再尝试，直接基于已有信息回答。",
                },
            ];
            // 用户允许
        } else {
            // 解析出input
            const arg = input;

            // 调用工具并写入数据库
            const { results } = await permitProtocol({
                fnName: tool_name,
                arg: arg,
                id: stepId,
                sendEvent,
            });

            // 更新对话历史
            messages = [
                ...messages,
                {
                    role: "tool",
                    tool_call_id: tool_call_id,
                    content: JSON.stringify(results),
                },
            ];
        }
        continueRound = readRound + 1;
    }

    // 工具调用循环
    for (let round = continueRound ?? 0; round < MAX_TOOL_ROUNDES; round++) {
        recordRound = round;

        // 请求模型厂商的URL，进行提问
        // 目的：询问AI是否需要调用工具函数
        const res = await fetch(endpoint.url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${endpoint.apiKey}`,
            },
            body: JSON.stringify({
                model: modelinfo.upstreamName,
                messages,
                tools: TOOLS,
                tool_choice: "auto",
                stream: false,
            }),
        });

        // 失败或者模型不支持工具调用
        if (!res.ok) {
            logger.warn(
                `[agent] 工具调用轮次失败 第${round}次调用: ${res.status} ${await res.text()}`,
            );
            // 失败只预估inputtokens，并存入计费表
            await calculateTokens({
                conn: pool,
                model: modelinfo.upstreamName,
                prompt: Math.ceil(
                    promptTextForEstimate(messages).length / CHARS_PER_TOKEN,
                ),
                // 不写0，防止替代免费模型影响统计
                completion: null,
                round: round,
                userId: user_id,
                messageId: message_id,
                sessionId: session_id,
                request_id: request_id,
                isEstimated: true,
            });
            break;
        }

        // 解析OpenAI风格的非流式SSE数据
        const data = await res.json();

        // 获取token用量
        const usAge = data.usage;

        // 解析日志
        if (res.ok && !usAge) logger.warn(`[agent] 200 但无 usage，检查字段名`);

        // 获取回复内容
        const assistantMsg = data.choices?.[0]?.message;

        // 请求成功usAge绝大概率存在，不存在自己估算
        await calculateTokens({
            conn: pool,
            model: modelinfo.upstreamName,
            prompt:
                usAge?.prompt_tokens ??
                // 输入值一定存在，可估计
                Math.ceil(
                    promptTextForEstimate(messages).length / CHARS_PER_TOKEN,
                ),
            completion:
                usAge?.completion_tokens ??
                // 算不出来代表未知问题，模型没有倍率，自己的问题等
                // 不可用0，0代表模型免费
                Math.ceil(assistantMsg?.content?.length / CHARS_PER_TOKEN) ??
                null,
            userId: user_id,
            sessionId: session_id,
            messageId: message_id,
            request_id: request_id,
            round: round,
            isEstimated: !usAge,
        });
        if (!assistantMsg) break;

        // 响应数据的判断
        // 是否调用了工具函数
        const toolCalls = assistantMsg.tool_calls;

        // 未调用则退出循环
        if (!toolCalls || toolCalls.length === 0) {
            break;
        }

        // 模型决定后，追加至数组
        messages = [...messages, assistantMsg];

        // 逐个执行模型要求调用的工具函数
        for (let call of toolCalls) {
            // 收集各个步骤的结果
            // 目的：告诉AI当前环节结束时的详细结果，AI可根据详细内容自动决定后续步骤
            let resultContent;

            // 获取函数协议的所需工具函数名
            const fnName = call?.function?.name;
            try {
                // 获得请求类型字段
                const args = JSON.parse(call.function.arguments);

                // 输入的请求内容
                const arg = args[TOOL_TABLE[fnName].key];
                if (!arg) {
                    logger.error(`未查找到需要的工具: ${fnName}`);
                    continue;
                }
                // 准备步骤持久化
                const { stepId } = await readyProtocol({
                    fnName: fnName,
                    arg: arg,
                    session_id: session_id,
                    user_id: user_id,
                    seq: round,
                    call_id: call.id,
                    context: messages,
                    message_id: message_id,
                    sendEvent,
                });

                // 危险操作中断
                if (TOOL_TABLE[fnName].isDangered) {
                    sendEvent("agent_step_awaiting", {
                        type: TOOL_TABLE[fnName].requestEvent,
                        [TOOL_TABLE[fnName].key]: arg,
                        stepId: stepId,
                        messageId: message_id,
                        sessionId: session_id,
                        isAgentRun: true,
                    });
                    return {
                        messages,
                        toolsUsed,
                        awaiting: true,
                        round: recordRound,
                    };
                }

                // 允许危险操作
                const { results } = await permitProtocol({
                    fnName: fnName,
                    arg: arg,
                    id: stepId,
                    sendEvent,
                });

                // 本次提问和调用结束，收集结果数据，作为AI的上下文内容
                resultContent = JSON.stringify(results);
                toolsUsed.push(`${fnName}(${arg})`);
            } catch (err) {
                logger.error(`[agent] 工具执行失败 ${fnName}`, err);

                // 执行失败
                resultContent = `执行失败：${err.message}`;
            }

            messages = [
                ...messages,
                { role: "tool", tool_call_id: call.id, content: resultContent },
            ];
        }
    }
    return { messages, toolsUsed, awaiting: false, round: recordRound };
}
const readyProtocol = async ({
    fnName,
    arg,
    session_id,
    user_id,
    seq,
    call_id,
    context,
    message_id,
    sendEvent,
}) => {
    logger.info(`[agent] 执行${TOOL_TABLE[fnName].value} ${arg}`);

    // 调用工具信息写入流
    sendEvent("agent_step", {
        type: TOOL_TABLE[fnName].startEvent,
        [TOOL_TABLE[fnName].key]: arg,
    });

    const isDangered = TOOL_TABLE[fnName].isDangered;

    try {
        const id = crypto.randomUUID();
        await pool.query(
            `INSERT INTO agent_step (id,session_id,user_id,round,status,input,tool_name,context,tool_call_id,message_id) VALUES(?,?,?,?,?,?,?,?,?,?)`,
            [
                id,
                session_id,
                user_id,
                seq,
                isDangered ? AGENT_STATUS[2] : AGENT_STATUS[0],
                JSON.stringify(arg || null),
                fnName,
                isDangered ? JSON.stringify(context) : null,
                isDangered ? call_id : null,
                message_id,
            ],
        );
        return { stepId: id };
    } catch (err) {
        logger.error(
            `agent开始调用工具时，更新数据库失败，工具名:${fnName},位于第${seq}个`,
            err,
        );
    }

    return { stepId };
};

const permitProtocol = async ({ fnName, arg, id, sendEvent }) => {
    // 开始搜索请求
    const tool = TOOL_TABLE[fnName].tool;
    const results = await tool(arg);

    // 调用结束后写入流
    sendEvent("agent_step", {
        type: TOOL_TABLE[fnName].doneEvent,
        [TOOL_TABLE[fnName].key]: arg,
        count: results.length,
        isAgentRun: false,
    });

    try {
        await pool.query(
            `UPDATE agent_step SET status = ?,output = ? WHERE id = ?`,
            [AGENT_STATUS[1], JSON.stringify(results), id],
        );
    } catch (err) {
        logger.error(
            `agent调用工具完成后，更新数据库失败，工具名:${fnName},位于第${seq}个 `,
            err,
        );
    }

    // 返回数据
    return { results };
};
