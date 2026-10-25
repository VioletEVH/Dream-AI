/**
 * * 注册接口
 *
 * * 读写竟态：多次间隔极短的读写操作会因数据重复，触发UNIQUE约束
 *
 * * 乐观检查：提升非竟态下的更快更友好的响应
 *
 * *
 */

import {
    pool,
    fail,
    success,
    verifyRequestBody,
    makeLogger,
} from "../../../server/lib/index.js";
import { REGISTER_SCORE } from "../../../shared/index.js";
import bcrypt from "bcryptjs";
export async function POST(req) {
    if (process.env.ALLOW_REGISTER !== "true") {
        return fail(403, "REGISTER_CLOSED", "注册暂未开放");
    }
    const logger = makeLogger("register/POST");
    try {
        // 请求体校验
        const { success: isParsed, data } = await verifyRequestBody(req);
        if (!isParsed) return fail(400, "DATA_REQUIRED", "请求体解析失败");

        const { userName, password, ensurePassword, email } = data ?? {};

        // 字段校验
        if (!userName || !password || !ensurePassword || !email) {
            return fail(400, "DATA_REQUIRED", "请填写完整数据");
        }

        // * 用户名校验
        if (userName.length < 2 || userName.length > 12) {
            return fail(400, "USERNAME_FAILED", "用户名格式错误");
        }

        // * 密码校验
        if (!/^[a-zA-Z0-9!@$%&*?_+.-]{8,16}$/.test(password)) {
            return fail(400, "PASSWORD_FAILED", "密码格式错误");
        }
        if (ensurePassword !== password) {
            return fail(400, "PASSWORD_FAILED", "两次密码不一致");
        }

        // * 邮箱验证
        if (
            !/^[a-zA-Z0-9.%!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z.-]+\.[a-zA-Z]{2,}$/.test(
                email,
            )
        ) {
            return fail(400, "EMAIL_FAILED", "邮箱格式错误");
        }
        // * 用户存在性检验
        const [exist] = await pool.query(
            `SELECT id FROM user WHERE name = ? OR email = ?`,
            [userName, email],
        );
        if (exist.length > 0) {
            return fail(409, "USER_HASEXISTS", "用户已存在");
        }

        // 哈希加密
        const hashPassword = await bcrypt.hash(password, 10);

        // * 事务
        // * 插入新用户(乐观检查，竟态读写判断)
        // * 更新用户的积分表
        // * 更新积分流水表
        const conn = await pool.getConnection();

        try {
            // 开启事务
            await conn.beginTransaction();

            // 添加用户
            const [user] = await conn.query(
                `INSERT INTO user (name,nickname,password,email) VALUES (?,?,?,?)`,
                [userName, `用户${userName}`, hashPassword, email],
            );
            // 更新积分表
            await conn.query(
                `INSERT INTO score (user_id,balance) VALUES(?,?)`,
                [user.insertId, REGISTER_SCORE],
            );

            // 更新积分流水表
            await conn.query(
                `INSERT INTO score_log (user_id,reason,delta,balance_after,request_id) VALUES(?,?,?,?,?)`,
                [
                    user.insertId,
                    "注册赠送",
                    REGISTER_SCORE,
                    REGISTER_SCORE,
                    crypto.randomUUID(),
                ],
            );

            await conn.commit();

            return success(
                200,
                "注册成功",
                {
                    id: user.insertId,
                    nickname: userName,
                },
                { "Cache-Control": "no-store" },
            );
        } catch (err) {
            await conn.rollback();

            // * 读写竟态处理
            if (err.code === "ER_DUP_ENTRY") {
                return fail(409, "USER_HASEXISTS", "用户名或邮箱已被使用");
            }
            throw err;
        } finally {
            await conn.release();
        }
    } catch (err) {
        logger.error(err);
        return fail(500, "SERVER_ERROR", "服务器内部错误");
    }
}
