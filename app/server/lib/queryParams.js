function toPositiveInt(raw, fallback) {
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 1) return fallback;
    return n;
}

export function parsePagination(
    req,
    { defaultLimit = 10, maxLimit = 50 } = {},
) {
    const params = new URL(req.url).searchParams;

    const page = toPositiveInt(params.get("page"), 1);
    const limit = Math.min(
        toPositiveInt(params.get("limit"), defaultLimit),
        maxLimit,
    );

    // offset 一定 >= 0：page 最小是 1，(1-1)*limit = 0
    const offset = (page - 1) * limit;

    return { page, limit, offset };
}

export function buildPageMeta(total, { page, limit }) {
    const safeTotal = Number(total) || 0;
    return {
        total: safeTotal,
        page,
        limit,
        // total = 0 时 totalPages 是 0，前端要据此显示空状态而不是"第 1 / 0 页"
        totalPages: Math.ceil(safeTotal / limit),
    };
}

export function escapeLike(keyword) {
    return String(keyword).replace(/\\/g, "\\\\").replace(/[%_]/g, "\\$&");
}

export function pickSort(raw, whitelist, fallbackKey) {
    // Object.hasOwn 而不是 whitelist[raw]：
    // 前端传 ?sort=constructor / __proto__ 时，普通取值会拿到继承来的属性
    // （一个函数），拼进 SQL 就是一堆垃圾。只认"自己身上真的有这个 key"。
    const key = raw && Object.hasOwn(whitelist, raw) ? raw : fallbackKey;
    return { key, sql: whitelist[key] };
}
