export const SESSION_STATUS = {
    ABORTED: 0,
    SUCCESS: 1,
    FAILED: 2,
};

export const SESSION_STATUS_TEXT = {
    [SESSION_STATUS.ABORTED]: "已中断",
    [SESSION_STATUS.SUCCESS]: "成功",
    [SESSION_STATUS.FAILED]: "失败",
};

// ===== user.status =====
export const USER_STATUS = {
    NORMAL: 0,
    BANNED: 1,
};

// ===== score.subscribe =====
export const SUBSCRIBE = {
    NULL: 0,
    MONTH: 1,
    QUARTER: 2,
    YEAR: 3,
};

export const SUBSCRIBE_TEXT = {
    [SUBSCRIBE.MONTH]: "月卡",
    [SUBSCRIBE.QUARTER]: "季卡",
    [SUBSCRIBE.YEAR]: "年卡",
};

// ===== 消息角色 =====
export const ROLE = {
    USER: "user",
    ASSISTANT: "assistant",
    SYSTEM: "system",
};

// cookie过期时间
export const SESSION_EXPIRED = 30 * 60 * 60;

// 头像允许格式
export const ALLOWED_TYPES = {
    "image/png": "png",
    "image/jpeg": "jpeg",
    "image/webp": "webp",
};
// 头像大小
export const MAX_SIZE = 2 * 1024 * 1024;

// 思考等级
export const THINK_LEVEL = {
    1: "low",
    2: "medium",
    3: "high",
};

// 开启agent
export const AGENT_MODEL = {
    0: false,
    1: true,
};

// agent消息
export const AGENT_NOTICE = {
    searching: "正在进行搜索，此过程稍显漫长，请耐心等待......",
    search_request: "是否允许AI进行搜索",
    search_done: "已获取到最新的数据,正在返回数据...",
    fetching: "获取网站文章信息中......",
    fetch_request: "是否允许AI获取目标网站的信息",
    fetch_done: "已获取到最新的数据,正在返回数据...",
};

export const AGENT_STATUS = {
    0: "abort",
    1: "done",
    2: "awaiting",
    3: "failed",
    4: "rejected",
};
export const AGENT_PERMITED = {
    approve: true,
    reject: false,
};

export const REGISTER_SCORE = 10000;

export const WEB_NAME = "Dream AI";
