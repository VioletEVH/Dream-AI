import * as cheerio from "cheerio";
export const fetchUrl = async (url) => {
    // url检验
    let parsed;
    try {
        parsed = new URL(url);
    } catch {
        return { error: `无效的 URL: ${url}` };
    }

    // http协议校验
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return { error: `不支持的协议：${parsed.protocol}` };
    }

    // 伪装浏览器请求
    let res;
    try {
        res = await fetch(url, {
            headers: {
                "User-Agent": "Mozilla/5.0 (compatible; AI-Assistant/1.0)",
            },
            signal: AbortSignal.timeout(10000),
        });
    } catch (err) {
        return { error: `请求失败：${err.message}` };
    }

    // 状态检验
    if (!res.ok) {
        return { error: `HTTP ${res.status}：无法访问该页面` };
    }

    // 获取返回类型
    // 目的：AI只能抓取文本内容的url
    const contentType = res.headers.get("Content-Type") ?? "";
    if (!contentType.includes("text/html")) {
        return {
            error: `该 URL 返回的不是 HTML（${contentType}），无法提取文字`,
        };
    }

    // 解析成文本
    const html = await res.text();
    const $ = cheerio.load(html);

    // 移除多余html内容
    $("script, style, nav, footer, header, aside, iframe, noscript").remove();

    // 对body内容处理
    // 删去空格
    const text = $("body").text().replace("\s+/g", "").trim();
    if (!text) {
        return { error: "页面没有可提取的文字内容" };
    }

    // 长度限制
    const MAX_LENGTH = 8000;
    const truncated = text.length > MAX_LENGTH;
    return {
        url,
        text: truncated
            ? text.slice(0, MAX_LENGTH) + "……（内容过长已截断）"
            : text,
        truncated,
    };
};
