import {
    pool,
    verifyRequestBody,
    getCurrentUser,
    success,
    fail,
    serverErrorResponse,
    authRequiredResponse,
    dataRequiredResponse,
    notFoundResponse,
} from "../../server/lib/index.js";
import { CODES } from "../../shared/index.js";

export async function GET() {
    try {
        // 用户校验
        const user = await getCurrentUser();
        if (!user) return success(200, "当前为游客模式", []);

        // 查询对话记录
        const [rows] = await pool.query(
            `SELECT id, title, updated_at AS updatedAt
             FROM sessions_record
             WHERE user_id = ?
             ORDER BY updated_at DESC
             LIMIT 10`,
            [user.id],
        );

        return success(200, "查询对话记录成功", rows);
    } catch (err) {
        console.error("[sessions-record GET]", err);
        return serverErrorResponse();
    }
}

export async function POST(req) {
    try {
        // 用户校验
        const user = await getCurrentUser();
        if (!user) return authRequiredResponse();

        // 请求体校验
        const {
            success: isSuccessed,
            data,
            message,
        } = await verifyRequestBody(req);
        if (!isSuccessed) {
            console.error("路由:[/api/sessions-record:]", message);
            return serverErrorResponse();
        }

        // 数据校验
        const { sessionId } = data;
        if (!sessionId) {
            console.error("路由:[/api/sessions-record]: 无效的sessionId");
            return dataRequiredResponse();
        }

        // 更新最新访问时间

        const [result] = await pool.query(
            `UPDATE sessions_record SET updated_at = NOW()
             WHERE id = ? AND user_id = ?`,
            [sessionId, user.id],
        );

        //  故意都返回 404、不区分 —— 区分了就等于告诉攻击者这个 id 真实存在
        if (result.affectedRows === 0)
            return notFoundResponse("对话记录不存在");

        return success(200, "更新成功");
    } catch (err) {
        console.error("[sessions-record POST]", err);
        return serverErrorResponse();
    }
}

export async function DELETE(req) {
    try {
        // 用户校验

        const user = await getCurrentUser();
        if (!user) return authRequiredResponse();

        // 请求体校验
        const {
            success: isSuccessed,
            data,
            message,
        } = await verifyRequestBody(req);
        if (!isSuccessed) {
            console.error("路由:[/api/sessions-record:]", message);
            return serverErrorResponse();
        }

        // 数据校验
        const { sessionId } = data;
        if (!sessionId) {
            console.error("路由:[/api/sessions-record]: 无效的sessionId");
            return dataRequiredResponse();
        }

        // 删除对话记录

        const [result] = await pool.query(
            `DELETE FROM sessions_record WHERE id = ? AND user_id = ?`,
            [sessionId, user.id],
        );

        if (result.affectedRows === 0)
            return notFoundResponse("对话记录不存在");

        return success(200, "删除成功");
    } catch (err) {
        console.error("[sessions-record DELETE]", err);

        if (err?.code === "ER_ROW_IS_REFERENCED_2") {
            return fail(
                409,
                CODES.DUPLICATE,
                "该对话仍有关联数据，暂时无法删除",
            );
        }
        return serverErrorResponse();
    }
}
