import { makeLogger, estimateCredits } from "./index.js";
const logger = makeLogger("[recordToken]");
export const calculateTokens = async ({
    conn,
    model,
    prompt,
    completion,
    messageId,
    userId,
    round = 0,
    sessionId,
    request_id,
    isEstimated,
}) => {
    try {
        // 允许为null，只能有一组tokens
        // 目的：请求失败时，有可能只有输入没有输出，或者都没有的情况
        let pt = prompt;
        let ct = completion;

        // 计算花费
        const cost = estimateCredits({
            model,
            promptTokens: prompt,
            completionTokens: completion,
        });

        // 存入数据库
        const sql = `${
            isEstimated
                ? ` estimated_prompt_tokens , estimated_completion_tokens `
                : ` prompt_tokens,
                completion_tokens `
        }`;
        await conn.query(
            `INSERT INTO llm_call(id,cost,model,round ,${sql},user_id,session_id,request_id,message_id) VALUES(?,?,?,?,?,?,?,?,?,?)
`,
            [
                crypto.randomUUID(),
                cost,
                model,
                round,
                pt,
                ct,
                userId,
                sessionId,
                request_id,
                messageId,
            ],
        );
        logger.info(`[agent] token埋点 第${round + 1}次调用模型`, {
            prompt_tokens: prompt,
            completion_tokens: completion,
            total_tokens: prompt + completion,
        });
    } catch (err) {
        logger.error("dbErr", err);
    }
};
