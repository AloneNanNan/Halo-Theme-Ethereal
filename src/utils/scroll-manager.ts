import {
  BANNER_HEIGHT,
  MAIN_PANEL_OVERLAPS_BANNER_HEIGHT,
  cssVhViewportHeight,
} from "../constants/constants";
import { bannerHomeHeight } from "./banner-sync";
import { readDurBannerMs } from "./dur-banner";

const NAVBAR_HEIGHT_PX = 72;
const BASE_SPACING_PX = 16;
const MOBILE_BREAKPOINT = 1024;
const SCROLL_DIRECTION_DEADZONE_PX = 8;
const NAVBAR_LOCK_TTL_MS = 8000;

let _backToTopBtn: HTMLElement | null = null;
let _toc: HTMLElement | null = null;
let _navbar: HTMLElement | null = null;
let _grid: HTMLElement | null = null;
let lastScrollY = window.scrollY;
let navbarHidden = false;

function getBackToTopBtn() {
  if (!_backToTopBtn?.isConnected)
    _backToTopBtn = document.getElementById("back-to-top-btn");
  return _backToTopBtn;
}
function getToc() {
  if (!_toc?.isConnected) _toc = document.getElementById("toc-wrapper");
  return _toc;
}
function getNavbar() {
  if (!_navbar?.isConnected)
    _navbar = document.getElementById("navbar-wrapper");
  return _navbar;
}
function getGrid() {
  if (!_grid?.isConnected) _grid = document.getElementById("main-grid");
  return _grid;
}

function scrollFunction() {
  const backToTopBtn = getBackToTopBtn();
  const toc = getToc();
  const navbar = getNavbar();
  const currentBannerHeight = document.body.classList.contains("is-home")
    ? bannerHomeHeight()
    : BANNER_HEIGHT;
  const vhViewport = cssVhViewportHeight();
  const bannerHeightPx = vhViewport * (currentBannerHeight / 100);
  const tocRevealHeightPx = vhViewport * (BANNER_HEIGHT / 100);

  const scrollY = window.scrollY;

  if (backToTopBtn) {
    backToTopBtn.classList.toggle("hide", scrollY <= bannerHeightPx);
  }

  if (toc) {
    const bannerDisplay = document.documentElement.dataset.bannerDisplay;
    const tocGated =
      bannerDisplay === "banner" || bannerDisplay === "fullscreen";
    const atTop = scrollY <= tocRevealHeightPx;
    toc.classList.toggle("toc-hide", tocGated && atTop);
    document.documentElement.classList.toggle(
      "toc-revealed",
      tocGated && !atTop,
    );
  }

  const navDynamic =
    window.innerWidth >= MOBILE_BREAKPOINT &&
    !!navbar &&
    document.documentElement.dataset.navbarFixed !== "true";

  const navbarLockRaw = document.documentElement.dataset.navbarLock;
  const navbarLocked =
    !!navbarLockRaw && Date.now() - Number(navbarLockRaw) < NAVBAR_LOCK_TTL_MS;

  if (navDynamic) {
    const threshold =
      bannerHeightPx -
      NAVBAR_HEIGHT_PX -
      MAIN_PANEL_OVERLAPS_BANNER_HEIGHT * BASE_SPACING_PX -
      BASE_SPACING_PX;
    if (navbarLocked) {
      if (scrollY > threshold) navbarHidden = true;
      lastScrollY = scrollY;
    } else if (scrollY <= threshold) {
      navbarHidden = false;
      lastScrollY = scrollY;
    } else {
      const delta = scrollY - lastScrollY;
      if (Math.abs(delta) > SCROLL_DIRECTION_DEADZONE_PX) {
        lastScrollY = scrollY;
        navbarHidden = delta > 0;
      }
    }
  } else {
    navbarHidden = false;
  }

  if (navbar) {
    navbar.classList.toggle("navbar-hidden", navbarHidden);
    navbar.toggleAttribute("inert", navbarHidden);
  }
  document.body.classList.toggle("dynamic-navbar-hidden", navbarHidden);
}

// 全屏首页向下箭头（#scroll-down-indicator）点击目标：手算平滑滚动到内容区。
// 落点 = 网格顶边 − --banner-home-content-gap − 固定导航栏高度，使 banner 底边
// 对齐视口顶部。Chrome 平滑 scrollIntoView 会忽略 scroll-margin，故必须手算；
// 间距读 CSS 变量按根字号换算。固定导航栏（html[data-navbar-fixed="true"]）
// 常驻且滚动后不隐藏，落点需再上移其高度（动态测量）；非固定模式为 0——桌面端
// 虽同为 fixed，但下滑即收起，无需让位
export function scrollDownToContent(): void {
  const grid = getGrid();
  if (!grid) return;
  const cs = getComputedStyle(document.documentElement);
  const gap =
    (parseFloat(cs.getPropertyValue("--banner-home-content-gap")) || 0) *
    (parseFloat(cs.fontSize) || 16);
  const navbarOffset =
    document.documentElement.dataset.navbarFixed === "true"
      ? getNavbar()?.getBoundingClientRect().height || 0
      : 0;
  window.scrollTo({
    top: window.scrollY + grid.getBoundingClientRect().top - gap - navbarOffset,
    behavior: "smooth",
  });
}

let scrollTicking = false;
window.addEventListener("scroll", function () {
  if (!scrollTicking) {
    requestAnimationFrame(function () {
      scrollFunction();
      scrollTicking = false;
    });
    scrollTicking = true;
  }
});

window.addEventListener("bannerModeChange", scrollFunction);

let lockstepToken = 0;

export function cancelLockstepScrollToTop(): void {
  lockstepToken++;
}

function createBezierEasing(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const sampleDX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number): number => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const dx = sampleX(t) - x;
      if (Math.abs(dx) < 1e-6) return sampleY(t);
      const d = sampleDX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= dx / d;
    }
    let lo = 0;
    let hi = 1;
    t = x;
    for (let i = 0; i < 24; i++) {
      const dx = sampleX(t);
      if (Math.abs(dx - x) < 1e-6) break;
      if (dx < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return sampleY(t);
  };
}

const PAGE_SWITCH_EASE = createBezierEasing(0.4, 0, 0.2, 1);

export function lockstepScrollToTop(): void {
  const startY = window.scrollY;
  if (startY <= 0) return;
  const duration = readDurBannerMs(document.documentElement);
  const token = ++lockstepToken;
  const startTime = performance.now();
  const cancelOnUserInput = () => cancelLockstepScrollToTop();
  const unbindUserInputGuard = () => {
    window.removeEventListener("wheel", cancelOnUserInput);
    window.removeEventListener("touchstart", cancelOnUserInput);
  };
  window.addEventListener("wheel", cancelOnUserInput, { passive: true });
  window.addEventListener("touchstart", cancelOnUserInput, { passive: true });
  const step = (now: number) => {
    if (token !== lockstepToken) {
      unbindUserInputGuard();
      return;
    }
    const progress = Math.min((now - startTime) / duration, 1);
    window.scrollTo(0, Math.round(startY * (1 - PAGE_SWITCH_EASE(progress))));
    if (progress < 1) requestAnimationFrame(step);
    else unbindUserInputGuard();
  };
  requestAnimationFrame(step);
}

export { scrollFunction };
