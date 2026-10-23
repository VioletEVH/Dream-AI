export const messages = {
    // ===== 认证 / 授权（4xx）=====
    AUTH_REQUIRED: "用户未登录", // 401 未登录或会话已失效
    INVALID_CREDENTIALS: "用户名或密码错误", // 401 用户名或密码错误（两种情况必须同一个 code）

    // ===== 请求数据（400）=====
    INVALID_BODY: "无效的请求体数据", // 请求体不是 JSON 对象
    DATA_REQUIRED: "请填写正确的数据", // 必填字段缺失
    INVALID_ID: "ID不合法", // id 不是合法 UUID
    INVALID_MODEL: "模型不存在或已下架", // 模型不存在或已下架
    MESSAGE_TOO_LONG: "消息过长", // 消息超长

    // ===== 资源 =====
    NOT_FOUND: "资源存在", // 404 不存在，或存在但不属于你（故意不区分）
    DUPLICATE: "请求的资源冲突", // 409 主键冲突（前端生成 id 撞车）
    ALREADY_EXISTS: "账户已被注册", // 409 注册时用户名已占用

    // ===== 业务 =====
    INSUFFICIENT_POINTS: "积分不足", // 402 积分不足

    // ===== 上游模型服务 =====
    RATE_LIMITED: "请求次数过多", // 429 频率限制（自己的或上游的）
    UPSTREAM_ERROR: "模型服务异常", // 502 模型服务异常（原因只写日志）

    // ===== 流式过程中 =====
    STREAM_ABORTED: "用户已中断", // 用户主动中断
    STREAM_FAILED: "传输过程遇到问题", // 流中途断开

    // ===== 兜底 =====
    SERVER_ERROR: "服务器错误", // 500 未预期的异常
    NETWORK_ERROR: "网络波动", // 前端专用：请求没发出去 / 断网
};
