// 时间截取
export const timeCut = (timeStamp) => {
  const time = new Date(timeStamp).toISOString();
  const year = time?.slice(0, 4);
  const day = time?.slice(5, 10);
  const date = time?.slice(11, 16);
  return `${year}.${day} ${date}`;
};
