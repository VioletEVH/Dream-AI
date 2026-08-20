export async function POST(req) {
  const { messages } = await req.json();

  const upstream = await fetch(
    "https://open.bigmodel.cn/api/paas/v4/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.ZHIPU_API_KEY}`,
      },
      body: JSON.stringify({
        model: "glm-5.2",
        messages,
        stream: true,
        temperature: 1.0,
      }),
    },
  );

  // 失败状态
  if (!upstream.ok) {
    const detail = await upstream.text();
    console.error("错误", detail);
    return Response.json(
      { error: ` 上游${upstream.status}`, detail },
      { status: upstream.status },
    );
  }

  // 内容接收
  // 整体式
  //const reply = data.choices?.[0]?.message?.content ?? "";
  return new Response(upstream.body, {
    headers: {
      "Content-Type": "text/event-stream charset=utf-8",
      "Cache-Control": "no-cache, no-transofrm",
      "X-Accel-Buffering": "no",
      Connection: "keep-alive",
    },
  });
}
