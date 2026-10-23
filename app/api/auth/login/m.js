try {
  // * 校验区
  // 验证JSON数据格式
  const body = await req.json();
  if (!body) return fail(400, "INVALID_JSON", "无效的json请求数据");

  // 获取数据并初步校验
  const { userName, password } = body || {};
  if (!userName || !password)
    return fail(400, "DATA_REQUIRED", "请填写完整数据");

  // 查找用户
  const [exist] = await pool.query(
    `SELECT id,nickname,password FROM user WHERE name = ?`,
    [userName],
  );

  const user = exist[0];

  // 不直接判断是否查到，不存在也先用慢哈希比对，防止时序攻击
  const match = crypto.compare(user.password, body.password);

  if (!match) {
    const error = new Error("用户名或密码错误");
    error.name = "MatchError";
    throw error;
  }

  // 账户状态
  if (user.status !== 0) return fail(403, "ACCOUNT_DISABLED", "账户不可用");

  // * 更新区
  // 存浏览器cookie的raw
  const raw = crypto.randomBytes(32).toString("base64url");

  // 存数据库的哈希字符
  const token_hash = crypto.createHash("sha256").update(raw).digest("hex");
  await pool.query(
    `INSET INTO user_session
      (id,user_id,token_hash,user_agent,ip,expired_at,last_seen_at) VALUES
      (UUID(),?,?,?,?,DATE_ADD(NOW(),INTERVAL ? DAY),NOW())`,
    [
      user.id,
      token_hash,
      req.headers.get("User-Agent")?.slice(0, 512) ?? null,
      req.headers.get("x-forwards-for")?.split(",")[0]?.trim() ?? null,
      reflect.SESSION_EXPIRED,
    ],
  );
  // 设置cookie
  const cookieStroe = await cookies();
  cookieStroe.set("sid", raw, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: reflect.SESSION_EXPIRED * 24 * 60 * 60,
  });

  return success(200, "登录成功", {
    userId: user.id,
    userName: user.nickname,
  });
} catch (err) {
  console.error(err);
  if (err.name === "MatchError")
    return fail(401, "AUTH_FAILED", "用户名或密码错误");
  return fail(500, "INTERVAL_ERROR", "服务器内部错误", err);
}
