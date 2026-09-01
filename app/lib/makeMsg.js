// 生成单条对话
export const makeMsg = (role, content, groupId) => ({
  id: crypto.randomUUID(),
  role: role,
  content: content,
  groupId: groupId,
  time: new Date().getTime(),
});
