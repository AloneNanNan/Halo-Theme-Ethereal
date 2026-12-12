/**
 * 从 DOM 中读取主题配置 JSON。
 * 缓存必须挂在 window.__themeConfig 上而不是模块级变量：本模块会同时被打进 app 主 bundle
 * 和 public/assets 下的经典脚本，模块级缓存各存一份，setThemeConfig 只改得到写入方那份，
 * 另一方永远停在 SSR 初始值。键名与 scripts/assets/_theme-config.ts 一致，两处共用同一个对象。
 */
export function getThemeConfig(): Record<string, unknown> | null {
  if (window.__themeConfig !== undefined) {
    return window.__themeConfig as Record<string, unknown> | null;
  }
  let config: Record<string, unknown> | null = null;
  try {
    const el = document.getElementById("theme-config");
    if (el?.textContent) config = JSON.parse(el.textContent);
  } catch {
    config = null;
  }
  window.__themeConfig = config;
  return config;
}

/**
 * 写入配置缓存。
 * 用于前端修改配置（如在线状态 PUT 写回）后同步缓存，
 * 使同会话内后续读取立即拿到最新值，实现无需刷新的"热更新"。
 */
export function setThemeConfig(config: Record<string, unknown>): void {
  window.__themeConfig = config;
}
