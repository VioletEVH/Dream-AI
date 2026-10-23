// 默认http状态码message
const getHttpStatusMessage = (status) => {
  if (status === 400) return "字段缺失";
  if (status === 401) return "账户未认证";
  if (status === 403) return "权限不足";
  if (status === 404) return "资源不存在";
  if (status === 406) return "返回的数据格式无匹配项";
  if (status === 409) return "资源冲突";
  if (status >= 500) return "服务器繁忙，请稍后再试";
  return "请求失败，请重试";
};

// 错误message
export const GetErrorMessage = (result, status) => {
  // 默认的http状态message
  const fallbackMessage = getHttpStatusMessage(status);

  // HTML
  if (result === null) return fallbackMessage;

  // 字符串
  if (typeof result === "string") {
    return result.trim() || fallbackMessage;
  }
  // 对象
  if (typeof result === "object" && result !== null) {
    return result.message || result.error || fallbackMessage;
  }
  // 默认返回
  return fallbackMessage;
};
export const GetSuccessMessage = (result) => {
  if (result === null) return "请求成功";

  // 字符串
  if (typeof result === "string") {
    return result.trim();
  }
  // 对象
  if (typeof result === "object" && result !== null) {
    return result.message;
  }
  return "请求成功";
};
