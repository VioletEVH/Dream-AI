import bcrypt from "bcryptjs";
import { conn } from "./connection.js";

// 测试数据
const test_userName = "xihaijinyouxuan";
const test_password = await bcrypt.hash("12346", 10);
const test_email = "2059226727@qq.com";
const test_input = "12346";
/**
 * * 注册测试
 * * 插入新用户，更新用户积分表，更新积分流水表
 */
const regist = async () => {
  /**
   * * 注册测试 - 用户表
   */
  try {
    // 创建用户
    const [insertUser] = await conn.query(
      `INSERT INTO user (name,nickname,password,email) VALUES(?,?,?,?)
       ON DUPLICATE KEY UPDATE password = VALUES(password)`,
      [test_userName, test_userName, test_password, test_email],
    );
    const [user] = await conn.query(`SELECT * FROM user WHERE name = ?`, [
      test_userName,
    ]);
    console.log("测试结果:", user[0]);

    // 赠送积分
    await conn.query(
      `INSERT INTO score (user_id,balance) VALUES(?,?) ON DUPLICATE KEY UPDATE balance = VALUES(balance)`,
      [user[0].id, 1000],
    );
    const [score] = await conn.query(`SELECT * FROM score WHERE user_id = ?`, [
      user[0].id,
    ]);
    console.log("测试结果:", score[0]);

    // 积分流水
    await conn.query(
      `INSERT INTO score_log (user_id,delta,balance_after,reason,request_id) VALUES(?,?,?,?,?)
        ON DUPLICATE KEY UPDATE balance_after = VALUES(balance_after)`,
      [user[0].id, +1000, score[0].balance, "注册赠送", "x"],
    );
    const [score_log] = await conn.query(
      `SELECT * FROM score_log WHERE user_id = ?`,
      [user[0].id],
    );
    console.log("流水表：", score_log);
  } catch (err) {
    console.error(err);
  } finally {
    conn.end();
  }
};

/**
 * * 登录测试
 */
const login = async () => {
  try {
    // 用户匹配
    const [user] = await conn.query(
      `SELECT password FROM user WHERE nickname = ?`,
      [test_userName],
    );
    console.log("查找用户", user[0].password);
    const match = await bcrypt.compare(`${test_input}`, user[0].password);
    if (!match) {
      console.log({
        success: false,
        status: 401,
        message: "用户名或密码错误 ",
      });
      return;
    }
    console.log({
      success: true,
      message: "登陆成功",
    });

    // 更新登录信息
    // 用户表
  } catch (err) {
    console.error(err);
  } finally {
    await conn.end();
  }
};

/**
 * * 会话记录测试
 */
