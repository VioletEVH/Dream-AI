export const CODES = {
    // ===== 认证 / 授权（4xx）=====
    AUTH_REQUIRED: "AUTH_REQUIRED", // 401 未登录或会话已失效
    INVALID_CREDENTIALS: "INVALID_CREDENTIALS", // 401 用户名或密码错误（两种情况必须同一个 code）
    ACCOUNT_DISABLED: "ACCOUNT_DISABLED", // 403 账户被封禁/停用（和"密码错误"必须分开：前端不该让他重试密码）

    // ===== 文件上传（400）=====
    INVALID_FILE: "INVALID_FILE", // 类型不在白名单里（图片 / 纯文本之外）

    FILE_TOO_LARGE: "FILE_TOO_LARGE", // 单个文件超过上限
    TOO_MANY_FILES: "TOO_MANY_FILES", // 一条消息带的附件数超过上限
    VISION_UNSUPPORTED: "VISION_UNSUPPORTED", // 当前模型看不了图片，让用户换模型

    // ===== 请求数据（400）=====
    INVALID_BODY: "INVALID_BODY", // 请求体不是 JSON 对象
    DATA_REQUIRED: "DATA_REQUIRED", // 必填字段缺失
    INVALID_ID: "INVALID_ID", // id 不是合法 UUID
    INVALID_MODEL: "INVALID_MODEL", // 模型不存在或已下架
    MESSAGE_TOO_LONG: "MESSAGE_TOO_LONG", // 消息超长

    // ===== 资源 =====
    NOT_FOUND: "NOT_FOUND", // 404 不存在，或存在但不属于你（故意不区分）
    DUPLICATE: "DUPLICATE", // 409 主键冲突（前端生成 id 撞车）
    ALREADY_EXISTS: "ALREADY_EXISTS", // 409 注册时用户名已占用

    // ===== 业务 =====
    INSUFFICIENT_POINTS: "INSUFFICIENT_POINTS", // 402 积分不足

    // ===== 上游模型服务 =====
    RATE_LIMITED: "RATE_LIMITED", // 429 频率限制（自己的或上游的）
    UPSTREAM_ERROR: "UPSTREAM_ERROR", // 502 模型服务异常（原因只写日志）

    // ===== 流式过程中 =====
    STREAM_ABORTED: "STREAM_ABORTED", // 用户主动中断
    STREAM_FAILED: "STREAM_FAILED", // 流中途断开

    // ===== 兜底 =====
    SERVER_ERROR: "SERVER_ERROR", // 500 未预期的异常
    NETWORK_ERROR: "NETWORK_ERROR", // 前端专用：请求没发出去 / 断网
};

/** 这些 code 重试有意义，前端可以显示"重试"按钮 */
export const RETRYABLE_CODES = [
    CODES.RATE_LIMITED,
    CODES.UPSTREAM_ERROR,
    CODES.STREAM_FAILED,
    CODES.SERVER_ERROR,
    CODES.NETWORK_ERROR,
];

export const isRetryable = (code) => RETRYABLE_CODES.includes(code);
