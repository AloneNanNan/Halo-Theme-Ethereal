export function getThemeConfig(): any {
  const w = window as unknown as {
    __themeConfig?: unknown;
  };
  if (w.__themeConfig !== undefined) return w.__themeConfig;
  const el = document.getElementById("theme-config");
  let parsed: unknown = null;
  if (el && el.textContent) {
    try {
      parsed = JSON.parse(el.textContent);
    } catch {
      parsed = null;
    }
  }
  w.__themeConfig = parsed;
  return parsed;
}
