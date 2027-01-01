import {
  bannerExtendVh,
  bannerHomeVh,
  calcBannerHeightExtend,
  cssVhViewportHeight,
  invalidateCssVhViewportHeight,
  writeBannerHeightExtend,
} from "../constants/constants";

function isFullscreenBanner(): boolean {
  return document.documentElement.dataset.bannerDisplay === "fullscreen";
}

export function bannerHomeHeight(): number {
  return bannerHomeVh(isFullscreenBanner());
}

const basePath = import.meta.env.BASE_URL.replace(/\/+$/, "");

function normalizePath(pathname: string): string {
  let value =
    pathname.replace(/\/+$/, "").replace(/\/index(?:\.html)?$/, "") || "/";
  if (basePath && (value === basePath || value.startsWith(basePath + "/"))) {
    value = value.slice(basePath.length).replace(/\/+$/, "") || "/";
  }
  return value;
}

function isHomePath(pathname = window.location.pathname): boolean {
  const homeUrl = document.body.dataset.homeUrl;
  const path = normalizePath(pathname);
  if (homeUrl) {
    const homePath = new URL(homeUrl, window.location.origin).pathname;
    return path === normalizePath(homePath);
  }
  return path === "/";
}
function isHomeSwitching(): boolean {
  return isHomePath() !== document.body.classList.contains("is-home");
}

function syncHomeClass(pathname = window.location.pathname) {
  document.body.classList.toggle("is-home", isHomePath(pathname));
}

// 重算延伸像素写入 CSS 变量（head 内联脚本负责首帧，此处负责运行期响应式与兜底）。
// 基准为 cssVhViewportHeight()（勿换 innerHeight——地址栏收展会让基准错位露缝）；
// 按 data-banner-display 现场判定，不用加载时快照。
function refreshBannerExtend(): void {
  const fullscreen =
    document.documentElement.dataset.bannerDisplay === "fullscreen";
  writeBannerHeightExtend(
    calcBannerHeightExtend(cssVhViewportHeight(), bannerExtendVh(fullscreen)),
  );
}

let resizeDebounceTimer = 0;
window.addEventListener("load", () => {
  invalidateCssVhViewportHeight();
  refreshBannerExtend();
});
window.addEventListener("resize", () => {
  window.clearTimeout(resizeDebounceTimer);
  resizeDebounceTimer = window.setTimeout(() => {
    resizeDebounceTimer = 0;
    invalidateCssVhViewportHeight();
    refreshBannerExtend();
  }, 200);
});

export { syncHomeClass, isHomePath, isHomeSwitching };
