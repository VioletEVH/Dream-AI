import { makeLogger } from "./index.js";
// 日志
const logger = makeLogger("[chat/POST]");

// 构造UTF8编码器
// 目的：作为Response的body只能接受UTF8字符串，正常请求获得的字符串塞进body会报错，这是它存在的唯一原因
const encoder = new TextEncoder();

// 自建流
// 目的：传入/执行自定义流事件

export const createStream = () => {
    // 流操作器
    let streamCtrl;

    let closed = false;

    // 构造自定义流
    const stream = new ReadableStream({
        // 流的运转是异步的，start在流被创建时立即且只执行一次，同时诞生一个流操作器
        // 目的：初始化，向外递出流操作器
        start(ctrl) {
            streamCtrl = ctrl;
        },

        cancel() {
            closed = true;
        },
    });

    // 流事件写入函数
    const sendEvent = (eventName, data) => {
        if (closed) return;

        try {
            streamCtrl.enqueue(
                encoder.encode(
                    `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`,
                ),
            );
        } catch (err) {
            closed = true;
        }
    };

    // 流关闭函数
    const closeStream = () => {
        if (closed) return;
        closed = true;
        try {
            streamCtrl.close();
        } catch {}
    };

    // 错误处理函数
    const errorStream = (eventName, data) => {
        // 写入错误事件
        sendEvent(eventName, data);

        // 关闭流
        closeStream();
    };

    // 泵送函数
    const enqueueStream = (data) => {
        if (closed) return;
        try {
            streamCtrl.enqueue(data);
        } catch {
            closed = true;
        }
    };

    const tee = async (data, full, save = async () => {}) => {
        let buffer;
        while (true) {
            buffer += data;
            const lines = buffer.split("\n\n") ?? [];
            buffer = lines.pop() ?? "";

            for (let line of lines) {
                // 拆分每个SSE单元
                const part = line.split("\n");

                // 错误事件
                const isError = part.some((p) => p.startsWith("error: "));

                // 数据片段
                const dataPart = part.find((p) => p.startsWith("data: "));
                if (!dataPart) continue;

                // 结束判断
                const done = dataPart.slice(5).trim();
                if (done === "[DONE]") {
                    await save();
                    return;
                }

                // 发现错误
                if (isError) {
                    // 存入数据库
                    await save();

                    // 关闭流
                    closeStream();
                    return;
                }

                // 解析
                const parsed = safeParse(dataPart);
                if (!parsed) {
                    logger.warn("遇到无法解析的JSON,已跳过");
                    continue;
                }

                // 拼接
                const delta = parsed.choices?.[0]?.delta?.content;
                if (delta) {
                    // 拼接
                    full += delta;
                }
            }
        }
    };

    return { sendEvent, stream, closeStream, errorStream, enqueueStream, tee };
};

function safeParse(text) {
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
}
