import { THEME_STORAGE_KEY, THEME_PREFERENCE, THEMES } from "./themeConfig.js";

export const themeInitScript = `
(function () {
  try {
    var pref = localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
    var valid = ${JSON.stringify(Object.values(THEME_PREFERENCE))};
    if (valid.indexOf(pref) === -1) pref = ${JSON.stringify(THEME_PREFERENCE.SYSTEM)};

    var theme = pref;
    if (pref === ${JSON.stringify(THEME_PREFERENCE.SYSTEM)}) {
      theme = window.matchMedia('(prefers-color-scheme: dark)').matches
        ? ${JSON.stringify(THEMES.DARK)}
        : ${JSON.stringify(THEMES.LIGHT)};
    }

    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  } catch (e) {
    /* localStorage 不可用（Safari 隐私模式等）→ 退回暗色。
       ★ 这个 try/catch 是必须的：这段脚本在 <head> 里同步执行,
         它抛异常会让整个文档解析中断,页面直接白屏。
         阻塞渲染的脚本必须保证自己绝不抛错。 */
    document.documentElement.dataset.theme = ${JSON.stringify(THEMES.DARK)};
  }
})();
`;
