const KEY = "api-chat-sessions";
const USER = "user";
/**
 *
 * @returns  save/parse: {
 *    success: true/false,
 *    sessions: [{id,title,time,session},{...}],
 *    time: Big INT
 * }
 */
export function loadSessions() {
  try {
    const save = localStorage.getItem(KEY);
    if (!save) {
      return { success: true, sessions: [], time: new Date().toISOString() };
    }
    console.log("从local取出", save);
    const parse = JSON.parse(save);

    return {
      success: true,
      sessions: parse ? parse : [],
      time: new Date().toISOString(),
    };
  } catch (err) {
    console.error("数据恢复遇到问题", err.message, err.stack);
    return { success: false, sessions: [], time: new Date().toISOString() };
  }
}
/**
 *
 * @param {*} sessions Array [{ id: String,title: String, time: new Date().getTime()},{...} ]
 * @returns
 */
export function saveSessions(sessions = []) {
  try {
    // 参数校验
    if (!sessions || !Array.isArray(sessions))
      return {
        success: false,
        message: "数据不合法",
        time: new Date().toISOString(),
      };

    // 持久化存储
    localStorage.setItem(KEY, JSON.stringify(sessions));

    return {
      success: true,
      message: "存储成功",
      time: new Date().toISOString(),
    };
  } catch (err) {
    console.error("数据存储失败", err.message, err.stack);
    return {
      success: false,
      message: err.message,
      time: new Date().toISOString(),
    };
  }
}
// 读取用户数据
/**
 *
 * @returns parse: {
 *    success: true/false,
 *    userName: String,
 *    lastModelOriginId:String,   default: "Anthropic"
 *    lastModelId: String,      default: "claude-sonnet-5"
 *    lastSession: Object { id: String, time: new Date().getItem(),maxAge: 36000},
 *    lastSessionId: String,
 *    maxAge: 36000
 *
 * }
 */
export function loadMemoryConfig() {
  const save = localStorage.getItem(USER);
  if (!save) return;
  try {
    const parse = JSON.parse(save);
    return parse ? parse : {};
  } catch (err) {
    console.error("恢复数据失败", err.stack);
  }
}

// 保存用户数据
export function saveMemoryConfig(
  config = {
    maxAge: 36000,
    lastModelId: "claude-opus-5-high",
  },
) {
  localStorage.setItem(USER, JSON.stringify(config));
}
