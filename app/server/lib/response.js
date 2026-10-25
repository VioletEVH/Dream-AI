import { CODES } from "../../shared/index.js";
const LAST_RESORT_MESSAGE = "操作失败，请重试";

export const fail = (status = 500, code, message, headersConfig = {}) => {
    // 兜底：code 和 message 都不允许是空的。
    // 空 code 会让前端的 switch 全部落空，空 message 会让弹窗显示一片空白。
    return Response.json(
        {
            success: false,
            code: code || CODES.SERVER_ERROR,
            message: message || LAST_RESORT_MESSAGE,
        },
        { status, headers: { "Cache-Control": "no-store", ...headersConfig } },
    );
};

export const success = (status = 200, message = "", data = null, headers) => {
    return Response.json(
        { success: true, message, data },
        {
            status,
            headers,
        },
    );
};

export const failFrom = (e) => fail(e?.status ?? 500, e?.code, e?.message);

export const serverErrorResponse = () =>
    fail(500, CODES.SERVER_ERROR, "服务器开小差了，请稍后重试");

export const dataRequiredResponse = () =>
    fail(400, CODES.DATA_REQUIRED, "请填写完整数据");

export const authRequiredResponse = () =>
    fail(401, CODES.AUTH_REQUIRED, "登录已失效，请重新登录");

export const invalidCredentialsResponse = () =>
    fail(400, CODES.INVALID_CREDENTIALS, "用户名或密码错误");

export const notFoundResponse = (message = "内容不存在或已被删除") =>
    fail(404, CODES.NOT_FOUND, message);

export const insufficientResponse = () =>
    fail(402, CODES.INSUFFICIENT_POINTS, "余额不足");

export const conflictResponse = () => fail(409, CODES.DUPLICATE, "资源冲突");
/**
 * @deprecated 拼写错误（infailed / CRDENTIALS），改用 invalidCredentialsResponse。
 * 暂时保留是为了别让旧代码一下全红；等全局搜索替换完就删掉这行。
 */
export const infailedCredentialsResponse = invalidCredentialsResponse;
