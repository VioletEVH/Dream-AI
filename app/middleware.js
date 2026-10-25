import { NextResponse } from "next/server";
// 域名白名单
const ALLOW_ORIGINS = new Set([
    "http://localhost:3000",
    "https://dreamy-ai.com",
]);

export function middleware(req) {
    const origin = req.headers.get("origin") ?? "";
    const isAllowed = ALLOW_ORIGINS.has(origin);

    if (req.method === "OPTIONS") {
        const res = new NextResponse(null, { status: 204 });
        if (isAllowed) {
            res.headers.set("Access-Control-Allow-Origin", origin);
            res.headers.set("Access-Control-Allow-Credentials", "true");
            res.headers.set(
                "Access-Control-Allow-Methods",
                "GET,POST,DELETE,PUT,OPTIONS,HEAD",
            );
            // 允许附带的请求头
            res.headers.set("Access-Control-Allow-Headers", "Content-Type");

            // 同一个预检请求，返回缓存
            // 判定方式：头，方法，源的组合
            res.headers.set("Access-Control-Max-Age", "86400");
        }
        return res;
    }

    const res = NextResponse.next();
    if (isAllowed) {
        res.headers.set("Access-Control-Allow-Origin", origin);
        res.headers.set("Access-Control-Allow-Credentials", "true");
    }
    res.headers.set("Vary", "Origin");
    return res;
}
export const config = {
    matcher: "/api/:path*",
};
