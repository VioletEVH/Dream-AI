import { fail } from "./index.js";
export const verifyRequestBody = async (req) => {
    let body;
    try {
        body = await req.json();
        return { success: true, message: "解析请求体成功", data: body };
    } catch (err) {
        return { success: false, message: "请求体解析失败", cause: err };
    }
};
