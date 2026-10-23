// 时间截取
export const timeCut = (timeStamp) => {
  const time = timeStamp?.slice(0, 10);
  const date = timeStamp?.slice(11, 16);
  return `${time}  ${date}`;
};
