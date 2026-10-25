import crypto, { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import {
    dataRequiredResponse,
    fail,
    pool,
    success,
    verifyRequestBody,
    makeLogger,
} from "../../../server/lib/index.js";
import { SESSION_EXPIRED } from "../../../shared/index.js";
export async function POST(req) {
    const logger = makeLogger("login/POST");
    try {
        // 请求体校验
        const { success: isParsed, data } = await verifyRequestBody(req);
        if (!isParsed) {
            return dataRequiredResponse();
        }
        // 数据校验
        const { userName, password } = data ?? {};
        if (!userName || !password)
            return fail(400, "DATA_REQUIRED", "请填写正确的数据");

        // 用户匹配
        const [check] = await pool.query(
            `SELECT id,nickname,password,status FROM user WHERE name = ?`,
            [userName],
        );
        const comparePassword = check[0]?.password;
        const compareHash = randomBytes(32).toString("base64url");

        const match = await bcrypt.compare(
            String(password),
            comparePassword ?? compareHash,
        );
        if (!match) {
            return fail(401, "AUTH_FAILED", "用户名或密码错误");
        }

        // 账户封禁判断
        if (check[0].status === 1) {
            return fail(403, "ACCOUNT_BANEND", "账户已被封禁");
        }

        // 更新cookie
        const raw = crypto.randomBytes(32).toString("base64url");

        // 更新数据库token
        const token = crypto.createHash("sha256").update(raw).digest("hex");

        // 展示信息
        const ip = req.headers.get("user-agent")?.slice(0, 512)?.trim() ?? null;
        const userAgent =
            req.headers.get("x-forward-for")?.split(",")?.[0].trim() ?? null;

        // * 事务
        const conn = await pool.getConnection();
        try {
            // 开启事务
            await conn.beginTransaction();

            // 插入账号活跃痕迹
            await conn.query(
                `INSERT INTO user_session (user_id,token_hash,user_agent,ip,expired_at,last_seen) VALUES(?,?,?,?,DATE_ADD(NOW(),INTERVAL ? DAY),NOW())`,
                [check[0].id, token, ip, userAgent, SESSION_EXPIRED],
            );

            // 更新用户表的活跃时间
            await conn.query(
                `UPDATE user SET last_login_at  = NOW() WHERE id = ?`,
                [check[0].id],
            );

            // 提交事务
            await conn.commit();
        } catch (err) {
            // 打印日志
            logger.error("更新数据过程遇到问题", err);

            // 回滚
            await conn.rollback();
            throw err;
        } finally {
            // 释放连接
            await conn.release();
        }

        // 设置cookie
        const cookieStore = await cookies();
        cookieStore.set("sid", raw, {
            httpOnly: true,
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
            secure: process.env.NODE_ENV === "production",
            path: "/",
            maxAge: SESSION_EXPIRED * 24 * 60 * 60,
        });

        return success(
            200,
            "登录成功",
            {
                id: check[0].id,
                nickname: check[0].nickname,
            },
            { "Cache-Control": "no-store" },
        );
    } catch (err) {
        logger.error("登录失败", err);
        return fail(500, "SERVER_ERROR", "服务器内部错误");
    }
}
