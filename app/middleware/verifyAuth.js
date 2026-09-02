import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET;
export function verifyAuth(req) {
  const authorization = req.header.get("Authorization");
  if (!authorization || !authorization.startsWith("Bearer ")) {
    return {
      user: null,
      code: "AUTH_REQUIRED",
      message: "用户未登录",
    };
  }
  const token = authorization.split(" ")[1];

  try {
    const decode = jwt.decode(token, JWT_SECRET);
    return {
      user: { userId: decode.userId, userName: decode.userName },
      message: "用户认证通过",
    };
  } catch (err) {
    return {
      user: null,
      code: "TOKEN_EXPIRED",
      message: "token无效或已过期",
      cause: err,
    };
  }
}
