import {
  AUTO_MODE,
  DARK_MODE,
  DEFAULT_THEME,
  LIGHT_MODE,
  bannerExtendVh,
  calcBannerHeightExtend,
  cssVhViewportHeight,
  writeBannerHeightExtend,
} from "../constants/constants.ts";
import type { LIGHT_DARK_MODE } from "../types/config";
import { readDurBannerMs } from "./dur-banner";
import { safeGetItem, safeRemoveItem, safeSetItem } from "./safe-storage";

let restoreTransitionFrame = 0;

function withoutThemeTransition(applyTheme: () => void) {
  const root = document.documentElement;
  root.classList.add("theme-switching");
  if (restoreTransitionFrame) {
    cancelAnimationFrame(restoreTransitionFrame);
  }

  applyTheme();

  root.getBoundingClientRect();
  restoreTransitionFrame = requestAnimationFrame(() => {
    restoreTransitionFrame = requestAnimationFrame(() => {
      root.classList.remove("theme-switching");
      restoreTransitionFrame = 0;
    });
  });
}

export function getDefaultHue(): number {
  const fallback = "250";
  const configCarrier = document.getElementById("config-carrier");
  return Number.parseInt(configCarrier?.dataset.hue || fallback, 10);
}

export function isHueFixed(): boolean {
  const configCarrier = document.getElementById("config-carrier");
  return (
    configCarrier?.dataset.hueFixed === "true" ||
    document.documentElement.dataset.hueFixed === "true"
  );
}

export function getHue(): number {
  if (isHueFixed()) {
    return getDefaultHue();
  }
  const stored = safeGetItem("hue");
  return stored ? Number.parseInt(stored, 10) : getDefaultHue();
}

export function setHue(hue: number): void {
  const nextHue = isHueFixed() ? getDefaultHue() : hue;
  if (!isHueFixed()) {
    safeSetItem("hue", String(nextHue));
  }
  const r = document.querySelector(":root") as HTMLElement;
  if (!r) {
    return;
  }
  r.style.setProperty("--hue", String(nextHue));
}

export function resolveSchemeDark(theme: LIGHT_DARK_MODE): boolean {
  if (theme === DARK_MODE) {
    return true;
  }
  if (
    theme === AUTO_MODE &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  ) {
    return true;
  }
  return false;
}

export function applyThemeToDocument(theme: LIGHT_DARK_MODE) {
  const root = document.documentElement;
  const wantDark = resolveSchemeDark(theme);
  root.style.colorScheme = wantDark ? "dark" : "light";
  // 插件配色契约（见 AGENTS.md 6.5）：必须在下方「渲染主题未变早退」之前更新——
  // auto ↔ dark 切换时实际明暗可能不变，但模式标记必须跟随
  root.dataset.colorScheme = theme;
  root.classList.remove(
    "color-scheme-auto",
    "color-scheme-light",
    "color-scheme-dark",
  );
  root.classList.add(`color-scheme-${theme}`);
  if (root.classList.contains("dark") === wantDark) {
    return;
  }
  withoutThemeTransition(() => {
    root.classList.toggle("dark", wantDark);
  });
}

let currentColorScheme: LIGHT_DARK_MODE = DEFAULT_THEME;

export function setTheme(theme: LIGHT_DARK_MODE, store = false): void {
  currentColorScheme = theme;
  if (store) {
    safeSetItem("theme", theme);
    safeSetItem("__user_chose_theme", "1");
  }
  applyThemeToDocument(theme);
}

window
  .matchMedia("(prefers-color-scheme: dark)")
  .addEventListener("change", () => {
    if (currentColorScheme === AUTO_MODE) {
      applyThemeToDocument(AUTO_MODE);
    }
  });

export function getStoredTheme(): LIGHT_DARK_MODE {
  var rawEcs = (window as any).__ecs;
  var rawEecs = (window as any).__eecs;

  var defaultScheme =
    rawEcs != null &&
    (rawEcs === LIGHT_MODE || rawEcs === DARK_MODE || rawEcs === AUTO_MODE)
      ? (rawEcs as LIGHT_DARK_MODE)
      : DEFAULT_THEME;

  var enableChange = rawEecs != null ? rawEecs : true;

  if (!enableChange) {
    return defaultScheme;
  }

  if (safeGetItem("__user_chose_theme")) {
    return (safeGetItem("theme") as LIGHT_DARK_MODE) || defaultScheme;
  }
  return defaultScheme;
}

export type PostListLayoutMode = "list" | "grid";

export interface VisitorSwitches {
  enable: boolean;
  appearance: boolean;
  wallpaper: boolean;
  effects: boolean;
}

function getCarrier(): HTMLElement | null {
  return document.getElementById("config-carrier");
}

function carrierBool(name: string, fallback: boolean): boolean {
  const raw = getCarrier()?.dataset?.[name];
  if (raw == null || raw === "") return fallback;
  return raw === "true";
}

let cachedVisitorSwitches: VisitorSwitches | null = null;

function readVisitorSwitches(): VisitorSwitches {
  const enable = carrierBool("visitorEnable", true);
  return {
    enable,
    appearance: enable && carrierBool("visitorAppearance", true),
    wallpaper: enable && carrierBool("visitorWallpaper", true),
    effects: enable && carrierBool("visitorEffects", true),
  };
}

export function getVisitorSwitches(): VisitorSwitches {
  if (!cachedVisitorSwitches) cachedVisitorSwitches = readVisitorSwitches();
  return cachedVisitorSwitches;
}

let pendingLayoutActions: Array<() => void> = [];

/** 内容区出场→入场过渡：切换列表/网格或瀑布流时，先给 #content-wrapper 挂
 *  content-exit-animating 播淡出，出场结束后按序应用待执行动作（后点的最后
 *  一次切换生效），再挂 content-entrance-animating 重放 fade-in-up。
 *  入场必须用独立类：onload-animation 会被 app.ts 的 animationend 委托在出场
 *  结束的同一事件里立即摘除，导致入场不播放。 */
function triggerContentTransition(afterExit: () => void): void {
  const content = document.getElementById("content-wrapper");
  if (!content) return;
  if (content.classList.contains("content-exit-animating")) {
    pendingLayoutActions.push(afterExit);
    return;
  }
  pendingLayoutActions = [];
  pendingLayoutActions.push(afterExit);
  content.classList.remove("content-entrance-animating");
  void content.offsetWidth;
  content.classList.add("content-exit-animating");
  content.addEventListener(
    "animationend",
    () => {
      content.classList.remove("content-exit-animating");
      const actions = pendingLayoutActions;
      pendingLayoutActions = [];
      actions.forEach((a) => a());
      void content.offsetWidth;
      content.classList.add("content-entrance-animating");
      content.addEventListener(
        "animationend",
        () => content.classList.remove("content-entrance-animating"),
        { once: true },
      );
    },
    { once: true },
  );
}

export function getStoredPostListLayout(): PostListLayoutMode | null {
  if (!getVisitorSwitches().appearance) return null;
  const stored = safeGetItem("postListLayout");
  return stored === "list" || stored === "grid" ? stored : null;
}

export function applyPostListLayout(mode: PostListLayoutMode): void {
  const container = document.getElementById("post-list-container");
  if (!container) return;
  const transitioning = document
    .getElementById("content-wrapper")
    ?.classList.contains("content-exit-animating");
  if (!transitioning) {
    const isGridNow = container.classList.contains("post-grid-mode");
    if ((mode === "grid") === isGridNow) return;
  }
  triggerContentTransition(() => {
    container.classList.toggle("post-grid-mode", mode === "grid");
    container.classList.toggle("post-list-mode", mode === "list");
    (window as any).__postListRelayout?.();
  });
}

export function setPostListLayout(mode: PostListLayoutMode): void {
  safeSetItem("postListLayout", mode);
  applyPostListLayout(mode);
}

export function getDefaultNavbarBlur(): boolean {
  return carrierBool("navbarBlur", false);
}

export function getDefaultCardBorder(): boolean {
  return carrierBool("cardBorder", false);
}

export function getDefaultCardFollowTheme(): boolean {
  return carrierBool("cardFollowTheme", false);
}

export function getStoredNavbarBlur(): boolean {
  if (!getVisitorSwitches().appearance) return getDefaultNavbarBlur();
  const stored = safeGetItem("navbarBlur");
  return stored == null ? getDefaultNavbarBlur() : stored === "true";
}

export function getStoredCardBorder(): boolean {
  if (!getVisitorSwitches().appearance) return getDefaultCardBorder();
  const stored = safeGetItem("cardBorder");
  return stored == null ? getDefaultCardBorder() : stored === "true";
}

export function getStoredCardFollowTheme(): boolean {
  if (!getVisitorSwitches().appearance) return getDefaultCardFollowTheme();
  const stored = safeGetItem("cardFollowTheme");
  return stored == null ? getDefaultCardFollowTheme() : stored === "true";
}

export function setNavbarBlur(enabled: boolean): void {
  safeSetItem("navbarBlur", String(enabled));
  document.body.classList.toggle("navbar-blur-enabled", enabled);
}

export function setCardBorder(enabled: boolean): void {
  safeSetItem("cardBorder", String(enabled));
  document.body.classList.toggle("card-border-enabled", enabled);
}

export function setCardFollowTheme(enabled: boolean): void {
  safeSetItem("cardFollowTheme", String(enabled));
  document.body.classList.toggle("card-follow-theme-enabled", enabled);
}

export function getDefaultPostListMasonry(): boolean {
  return carrierBool("masonryDefault", false);
}

export function getStoredPostListMasonry(): boolean {
  if (!getVisitorSwitches().appearance) return getDefaultPostListMasonry();
  const stored = safeGetItem("postListMasonry");
  return stored == null ? getDefaultPostListMasonry() : stored === "true";
}

export function applyPostListMasonry(enabled: boolean): void {
  const container = document.getElementById("post-list-container");
  if (!container) return;
  const transitioning = document
    .getElementById("content-wrapper")
    ?.classList.contains("content-exit-animating");
  if (!transitioning) {
    const masonryNow = container.getAttribute("data-masonry") !== "false";
    if (masonryNow === enabled) return;
  }
  triggerContentTransition(() => {
    container.setAttribute("data-masonry", enabled ? "true" : "false");
    (window as any).__postListRelayout?.();
  });
}

export function setPostListMasonry(enabled: boolean): void {
  safeSetItem("postListMasonry", String(enabled));
  applyPostListMasonry(enabled);
}

export interface WallpaperParams {
  opacity: number;
  blur: number;
  cardAlpha: number;
}

function parseNum(raw: string | undefined, fallback: number): number {
  const n = Number.parseFloat(raw ?? "");
  return Number.isFinite(n) ? n : fallback;
}

export function getDefaultWallpaperParams(): WallpaperParams {
  const d = getCarrier()?.dataset ?? {};
  return {
    opacity: parseNum(d.wallpaperOpacity, 0.8),
    blur: parseNum(d.wallpaperBlur, 10),
    cardAlpha: parseNum(d.wallpaperCardAlpha, 0.6),
  };
}

export function getStoredWallpaperParams(): WallpaperParams {
  const defaults = getDefaultWallpaperParams();
  if (!getVisitorSwitches().wallpaper) return defaults;
  return {
    opacity: parseNum(
      safeGetItem("wallpaperOpacity") ?? undefined,
      defaults.opacity,
    ),
    blur: parseNum(safeGetItem("wallpaperBlur") ?? undefined, defaults.blur),
    cardAlpha: parseNum(
      safeGetItem("wallpaperCardAlpha") ?? undefined,
      defaults.cardAlpha,
    ),
  };
}

export function applyWallpaperParams(params: WallpaperParams): void {
  const body = document.body;
  if (!body) return;
  body.style.setProperty(
    "--transparent-wallpaper-opacity",
    String(params.opacity),
  );
  body.style.setProperty("--transparent-wallpaper-blur", `${params.blur}px`);
  body.style.setProperty("--transparent-card-alpha", String(params.cardAlpha));
}

export function setWallpaperParam(
  key: "wallpaperOpacity" | "wallpaperBlur" | "wallpaperCardAlpha",
  value: number,
): void {
  safeSetItem(key, String(value));
  applyWallpaperParams(getStoredWallpaperParams());
}

export type BannerDisplayMode =
  "disabled" | "banner" | "fullscreen" | "transparent";

const BANNER_DISPLAY_MODES: BannerDisplayMode[] = [
  "disabled",
  "banner",
  "fullscreen",
  "transparent",
];

function isBannerDisplayMode(value: unknown): value is BannerDisplayMode {
  return (
    typeof value === "string" &&
    (BANNER_DISPLAY_MODES as string[]).includes(value)
  );
}

export function getDefaultBannerDisplay(): BannerDisplayMode {
  const raw = getCarrier()?.dataset?.bannerDisplayDefault;
  return isBannerDisplayMode(raw) ? raw : "banner";
}

export function getStoredBannerDisplay(): BannerDisplayMode {
  if (!getVisitorSwitches().wallpaper) return getDefaultBannerDisplay();
  const stored = safeGetItem("bannerDisplay");
  return isBannerDisplayMode(stored) ? stored : getDefaultBannerDisplay();
}

/** 按目标模式重算 --banner-height-extend px（全屏 65vh / 横幅 30vh），与
 *  constants.ts 的 calcBannerHeightExtend 同式（head 内联脚本亦如此，数值
 *  来源 constants.ts，勿硬编码）。disabled/transparent 模式不使用延伸量
 *  （横幅隐藏 / 固定定位覆写），按横幅值写入即可 */
function applyBannerExtend(mode: BannerDisplayMode): void {
  writeBannerHeightExtend(
    calcBannerHeightExtend(
      cssVhViewportHeight(),
      bannerExtendVh(mode === "fullscreen"),
    ),
  );
}

let bannerTransitionTimer: number | undefined;

function openBannerTransitionWindow(root: HTMLElement): void {
  if (bannerTransitionTimer !== undefined) {
    window.clearTimeout(bannerTransitionTimer);
  }
  root.classList.add("banner-mode-transitioning");
  void root.offsetWidth;
  bannerTransitionTimer = window.setTimeout(
    () => {
      root.classList.remove("banner-mode-transitioning");
      bannerTransitionTimer = undefined;
    },
    readDurBannerMs(root) + 100,
  );
}

export function applyBannerDisplay(mode: BannerDisplayMode): void {
  const root = document.documentElement;
  const body = document.body;
  const enableBanner = mode === "banner" || mode === "fullscreen";

  openBannerTransitionWindow(root);
  root.setAttribute("data-banner-display", mode);
  applyBannerExtend(mode);
  body.classList.toggle("enable-banner", enableBanner);

  window.dispatchEvent(new CustomEvent("bannerModeChange", { detail: mode }));
}

export function setBannerDisplay(mode: BannerDisplayMode): void {
  safeSetItem("bannerDisplay", mode);
  applyBannerDisplay(mode);
}

export type FullscreenLayoutMode = "classic" | "hero";

const FULLSCREEN_LAYOUT_MODES: FullscreenLayoutMode[] = ["classic", "hero"];

function isFullscreenLayoutMode(value: unknown): value is FullscreenLayoutMode {
  return (
    typeof value === "string" &&
    (FULLSCREEN_LAYOUT_MODES as string[]).includes(value)
  );
}

export function getDefaultFullscreenLayout(): FullscreenLayoutMode {
  const raw = getCarrier()?.dataset?.fullscreenLayoutDefault;
  return raw === "hero" ? "hero" : "classic";
}

export function getStoredFullscreenLayout(): FullscreenLayoutMode {
  if (!getVisitorSwitches().wallpaper) return getDefaultFullscreenLayout();
  const stored = safeGetItem("fullscreenLayout");
  return isFullscreenLayoutMode(stored) ? stored : getDefaultFullscreenLayout();
}

/** 应用全屏布局：写 html[data-fullscreen-layout] 并派发 fullscreenLayoutChange 供 hero
 *  斜坡等脚本监听。必须先挂过渡窗口（同 applyBannerDisplay）：位置由「top + translate」
 *  相抵拼出，缺窗口时 translate 单独跑而 top 瞬时，会出现「壁纸上下摆动」。 */
export function applyFullscreenLayout(mode: FullscreenLayoutMode): void {
  const root = document.documentElement;
  openBannerTransitionWindow(root);
  root.setAttribute("data-fullscreen-layout", mode);
  window.dispatchEvent(
    new CustomEvent("fullscreenLayoutChange", { detail: mode }),
  );
}

export function setFullscreenLayout(mode: FullscreenLayoutMode): void {
  safeSetItem("fullscreenLayout", mode);
  applyFullscreenLayout(mode);
}

export function resetFullscreenLayout(): void {
  safeRemoveItem("fullscreenLayout");
  applyFullscreenLayout(getDefaultFullscreenLayout());
}

export function getDefaultWave(): boolean {
  return carrierBool("waveDefault", true);
}

export function getStoredWave(): boolean {
  if (!getVisitorSwitches().wallpaper) return getDefaultWave();
  const stored = safeGetItem("bannerWave");
  return stored == null ? getDefaultWave() : stored === "true";
}

export function applyWave(enabled: boolean): void {
  document.body.classList.toggle("wave-disabled", !enabled);
}

export function setWave(enabled: boolean): void {
  safeSetItem("bannerWave", String(enabled));
  applyWave(enabled);
}

export function getDefaultBannerTitle(): boolean {
  return carrierBool("bannerTitleDefault", true);
}

export function getStoredBannerTitle(): boolean {
  if (!getVisitorSwitches().wallpaper) return getDefaultBannerTitle();
  const stored = safeGetItem("bannerTitle");
  return stored == null ? getDefaultBannerTitle() : stored === "true";
}

export function applyBannerTitle(enabled: boolean): void {
  document.body.classList.toggle("banner-title-disabled", !enabled);
  if (enabled) {
    const title = document.getElementById("banner-title");
    const sub = document.getElementById("banner-subtitle-wrapper");
    const links = document.getElementById("banner-links");
    for (const el of [title, sub, links]) {
      if (el) {
        el.style.opacity = "";
        el.style.animation = "";
      }
    }
    const overlay = document.getElementById("banner-overlay");
    if (overlay) {
      overlay.classList.add("banner-title-enter");
      overlay.addEventListener(
        "animationend",
        () => overlay.classList.remove("banner-title-enter"),
        { once: true },
      );
    }
  }
}

export function setBannerTitle(enabled: boolean): void {
  safeSetItem("bannerTitle", String(enabled));
  applyBannerTitle(enabled);
}

export function getDefaultSakuraEnabled(): boolean {
  return carrierBool("sakuraDefault", false);
}

export function getStoredSakuraEnabled(): boolean {
  if (!getVisitorSwitches().effects) return getDefaultSakuraEnabled();
  const stored = safeGetItem("sakuraEnabled");
  return stored == null ? getDefaultSakuraEnabled() : stored === "true";
}

export function applySakura(enabled: boolean): void {
  window.dispatchEvent(
    new CustomEvent("sakuraToggle", { detail: { enabled } }),
  );
}

export function setSakuraEnabled(enabled: boolean): void {
  safeSetItem("sakuraEnabled", String(enabled));
  applySakura(enabled);
}

export function resetPostListLayout(): void {
  safeRemoveItem("postListLayout");
  const container = document.getElementById("post-list-container");
  const server = container?.dataset.serverLayout;
  if (server === "grid" || server === "list") {
    applyPostListLayout(server);
  }
}

export function resetCardStyle(): void {
  safeRemoveItem("cardBorder");
  safeRemoveItem("cardFollowTheme");
  safeRemoveItem("navbarBlur");
  safeRemoveItem("postListMasonry");
  document.body.classList.toggle("card-border-enabled", getDefaultCardBorder());
  document.body.classList.toggle(
    "card-follow-theme-enabled",
    getDefaultCardFollowTheme(),
  );
  document.body.classList.toggle("navbar-blur-enabled", getDefaultNavbarBlur());
  applyPostListMasonry(getDefaultPostListMasonry());
}

export function resetWallpaperParams(): void {
  safeRemoveItem("wallpaperOpacity");
  safeRemoveItem("wallpaperBlur");
  safeRemoveItem("wallpaperCardAlpha");
  applyWallpaperParams(getDefaultWallpaperParams());
}

export function resetWallpaperMode(): void {
  safeRemoveItem("bannerDisplay");
  applyBannerDisplay(getDefaultBannerDisplay());
}

export function resetWave(): void {
  safeRemoveItem("bannerWave");
  applyWave(getDefaultWave());
}

export function resetBannerTitle(): void {
  safeRemoveItem("bannerTitle");
  applyBannerTitle(getDefaultBannerTitle());
}

export function resetSakura(): void {
  safeRemoveItem("sakuraEnabled");
  applySakura(getDefaultSakuraEnabled());
}
