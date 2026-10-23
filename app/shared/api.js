export const API = {
    // 认证
    REGISTER: "/api/auth/register",
    LOGIN: "/api/auth/login",
    LOGOUT: "/api/auth/logout",

    // 对话
    CHAT: "/api/chat",
    SESSIONS_RECORD: "/api/sessions-record",

    SESSIONS_HISTORY: "/api/sessions-record/history",

    // 模型
    MODELS: "/api/models",

    // 头像
    AVATAR: "/api/avatar",

    // 聊天附件

    FILES: "/api/files",

    FILE_ITEM: (id) => `/api/files/${encodeURIComponent(id)}`,

    // 积分
    SCORE: "/api/score",
    SCORE_LOG: "/api/score_log",

    INITIAL: "/api/initial",
};

/** 服务端之间互相 fetch 时才需要绝对地址（目前用不到，留个正确写法） */
export const absoluteUrl = (path) => {
    const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://127.0.0.1:3000";
    return `${base}${path}`;
};
