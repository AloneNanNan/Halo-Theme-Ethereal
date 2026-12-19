import { readDurBannerMs } from "../../utils/dur-banner";

(() => {
  if (typeof window === "undefined" || window.__fullscreenHeroBound) return;
  window.__fullscreenHeroBound = true;

  const BLUR_RAMP_SCROLL = 300;
  const BLUR_QUANTIZE_STEP = 2;
  const TITLE_FADE_RATIO = 0.5;
  const TITLE_LINK_FADE_THRESHOLD = 0.5;
  const INDICATOR_HIDE_SCROLL = 100;
  const SMOOTH_TAIL = 100;

  let ticking = false;
  let cachedMaxBlur: number | null = null;
  let lastWrittenBlur = "";
  let lastTitleTransform = "";
  let lastTitleOpacity = "";
  let lastTitleFaded = false;
  let indicatorHidden = false;
  let smoothTimer: number | null = null;
  let lastState = "";

  function isHeroFullscreen(): boolean {
    const html = document.documentElement;
    return (
      html.getAttribute("data-banner-display") === "fullscreen" &&
      html.getAttribute("data-fullscreen-layout") === "hero"
    );
  }

  function readMaxBlur(el: HTMLElement): number {
    if (cachedMaxBlur !== null) return cachedMaxBlur;
    const raw = getComputedStyle(el)
      .getPropertyValue("--wallpaper-blur-max")
      .trim();
    const n = parseFloat(raw);
    cachedMaxBlur = Number.isFinite(n) && n > 0 ? n : 0;
    return cachedMaxBlur;
  }

  function writeBlur(el: HTMLElement, value: string): void {
    if (value === lastWrittenBlur) return;
    lastWrittenBlur = value;
    el.style.setProperty("--hero-wallpaper-blur", value);
  }

  function resetBlur(el: HTMLElement): void {
    if (lastWrittenBlur === "") return;
    lastWrittenBlur = "";
    el.style.removeProperty("--hero-wallpaper-blur");
  }

  function writeTitle(transform: string, opacity: string): void {
    const el = document.getElementById("banner-overlay");
    if (!el) return;
    if (transform !== lastTitleTransform) {
      lastTitleTransform = transform;
      el.style.transform = transform;
    }
    if (opacity !== lastTitleOpacity) {
      lastTitleOpacity = opacity;
      el.style.opacity = opacity;
      // 淡到阈值以下 → 挂 hero-title-faded，由 components.css 禁用 #banner-links 的
      // 指针事件（opacity 关不掉指针事件）。本函数滚动时逐帧调用，类切换必须记忆化
      const faded = parseFloat(opacity) < TITLE_LINK_FADE_THRESHOLD;
      if (faded !== lastTitleFaded) {
        lastTitleFaded = faded;
        el.classList.toggle("hero-title-faded", faded);
      }
    }
  }

  function resetTitle(): void {
    if (lastTitleTransform === "" && lastTitleOpacity === "" && !lastTitleFaded)
      return;
    lastTitleTransform = "";
    lastTitleOpacity = "";
    lastTitleFaded = false;
    const el = document.getElementById("banner-overlay");
    if (!el) return;
    el.style.removeProperty("transform");
    el.style.removeProperty("opacity");
    el.classList.remove("hero-title-faded");
  }

  function releaseTitleToCss(): void {
    if (lastTitleOpacity === "") return;
    lastTitleOpacity = "";
    document.getElementById("banner-overlay")?.style.removeProperty("opacity");
  }

  function syncIndicator(shouldHide: boolean): void {
    if (shouldHide === indicatorHidden) return;
    indicatorHidden = shouldHide;
    document
      .getElementById("scroll-down-indicator")
      ?.classList.toggle("hide", shouldHide);
  }

  function smoothTransition(): void {
    const root = document.documentElement;
    const window_ = readDurBannerMs(root) + SMOOTH_TAIL;
    root.classList.add("hero-blur-transitioning");
    if (smoothTimer !== null) window.clearTimeout(smoothTimer);
    smoothTimer = window.setTimeout(() => {
      smoothTimer = null;
      root.classList.remove("hero-blur-transitioning");
    }, window_);
  }

  function reconcileState(): { hero: boolean; home: boolean } {
    const hero = isHeroFullscreen();
    const home = document.body.classList.contains("is-home");
    const state = !hero ? "off" : home ? "hero-home" : "hero-other";
    if (state !== lastState) {
      if (lastState !== "") smoothTransition();
      lastState = state;
    }
    return { hero, home };
  }

  function sync(): void {
    const wrapper = document.getElementById("banner-wrapper");
    if (!wrapper) return;

    const { hero, home } = reconcileState();
    const scrollY = window.pageYOffset || document.documentElement.scrollTop;

    syncIndicator(hero && home && scrollY > INDICATOR_HIDE_SCROLL);

    if (!hero) {
      resetBlur(wrapper);
      resetTitle();
      return;
    }

    if (!home) {
      writeBlur(wrapper, `${readMaxBlur(wrapper)}px`);
      releaseTitleToCss();
      return;
    }

    const max = readMaxBlur(wrapper);
    const ratio = Math.min(scrollY / BLUR_RAMP_SCROLL, 1);
    writeBlur(
      wrapper,
      `${Math.floor((ratio * max) / BLUR_QUANTIZE_STEP) * BLUR_QUANTIZE_STEP}px`,
    );

    if (document.documentElement.classList.contains("home-switch")) return;

    const fade = window.innerHeight * TITLE_FADE_RATIO;
    const titleRatio = fade > 0 ? Math.min(scrollY / fade, 1) : 0;
    writeTitle(`translateY(${-scrollY}px)`, String(1 - titleRatio));
  }

  function frame(): void {
    ticking = false;
    sync();
  }

  function request(): void {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(frame);
  }

  const refresh = (): void => {
    cachedMaxBlur = null;
    reconcileState();
    request();
  };

  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("bannerModeChange", refresh);
  window.addEventListener("fullscreenLayoutChange", refresh);

  const observer = new MutationObserver(refresh);
  observer.observe(document.body, {
    attributes: true,
    attributeFilter: ["style", "class"],
  });

  // Swup 换页：三个钩子都挂一遍（content:replace 时 is-home 未必已切换，横幅
  // 模式刻意延后到 page:view 才整体滑动），靠记忆化写入避免重复开销。
  // ⚠️ swup 实例由 @swup/astro 在 load 后经 requestIdleCallback + 动态 import
  // 才创建，本脚本执行时（defer）必然拿不到 —— 必须像 app.ts / navbar.js 一样
  // 用 swup:enable 兜底，否则钩子静默丢失（症状：切回首页后标题停在上一轮滚动
  // 遗留的位置，要滚动一下才归位）
  const bindSwupHooks = (): void => {
    const hooks = window.swup?.hooks;
    if (!hooks) return;
    hooks.on("content:replace", refresh);
    hooks.on("page:view", refresh);
    hooks.on("animation:in:end", refresh);
  };
  if (window.swup?.hooks) {
    bindSwupHooks();
  } else {
    document.addEventListener("swup:enable", bindSwupHooks, { once: true });
  }

  document.addEventListener("banner:visible", () => {
    cachedMaxBlur = null;
    sync();
  });

  sync();
})();
