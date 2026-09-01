// 请求模型函数
/**
 *
 * @param {*} messages [Array-Object] 对话历史
 * @param {*} groupId [Number] 对话轮数
 * @param {*} abort [useRef] 外部的请求终止控制变量
 * @param {*} onUpdater [Function] 流式数据追加更新函数，所需参数：groupId，delta-最终解析出的内容
 */
export const streamRequest = async (messages, { signal, onDelta }) => {
  // 构建fetch请求
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messages: messages }),
    signal: signal,
  });

  // 状态判断
  if (!res.ok) {
    const detail = await res.text();
    console.error("错误", detail);
    const error = new Error();
    error.name = "HTTP Error";
    error.status = res.status;
    error.detail = detail;
    throw error;
  }

  // 流式读取
  // 响应体读取器
  const reader = res.body.getReader();

  // SSE字符数组解析器
  const decoder = new TextDecoder("utf8");

  // 收集回复内容
  let buffer = "";

  while (true) {
    // 读取内容
    // 获得字符数组value
    const { done, value } = await reader.read();
    if (done) break;

    // 解析字符数组
    const text = decoder.decode(value, { stream: true });

    // 拼接新字符串以及不完整的旧字符串
    buffer += text;

    // 处理消息不完整情况
    // 消息的存在形式可能：'data:...\n\n data:...\'
    const parts = buffer.split("\n\n");

    // 导出永远可能残缺的最后一段字符串
    buffer = parts.pop();

    for (let part of parts) {
      // 清洗复杂数据
      // 数据可能形式： " id
      //                 event
      //                 data "
      const data = part.split("\n").find((d) => d.startsWith("data:"));
      if (!data) continue;

      // 只获取data的对象内容
      const json = data.slice(5).trim();

      // SSE数据结束的标志：最后一组数据的data为"[DONE]"
      if (json === "[DONE]") break;
      try {
        // 解析JSON字符串
        const parse = JSON.parse(json);

        // 获取每段data的回复内容
        const delta = parse.choices?.[0].delta?.content;
        console.log(delta);
        if (delta) {
          onDelta(delta);
        }
      } catch (err) {
        console.warn("解析JSON数据时遇到问题,已跳过", json, err);
      }
    }
  }
};
