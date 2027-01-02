import "../styles/global.css";
import "../styles/utilities.css";
import "../styles/variables.css";
import "../styles/comment-widget.css";
import "../styles/base.css";
import "../styles/theme-transition.css";
import "../styles/components.css";
import "../styles/markdown.css";
import "../styles/transition.css";
import "../styles/speed.css";
import "../styles/scrollbar.css";
import "../styles/external-link-modal.css";
import "../styles/link-apply-modal.css";
import "../styles/profile-status.css";
import "../styles/user-panel.css";
import "../styles/music-player.css";
import "../styles/toast.css";
import "../styles/image-loading.css";
import "../utils/toast";

import "overlayscrollbars/styles/overlayscrollbars.css";

import {
  HERO_TITLE_REVEAL_WINDOW_MS,
  SWUP_SCROLL_END_FALLBACK_MS,
  SWUP_VISIT_END_DELAY,
} from "../constants/constants";
import {
  setTheme,
  getStoredTheme,
  getHue,
  setHue,
} from "../utils/setting-utils";
import {
  cancelLockstepScrollToTop,
  lockstepScrollToTop,
  scrollDownToContent,
  scrollFunction,
} from "../utils/scroll-manager";
import {
  isHomePath,
  isHomeSwitching,
  syncHomeClass,
} from "../utils/banner-sync";
import { initLegacyAdmonitions } from "../utils/legacy-admonitions";
import { initExternalLinkRedirect } from "../utils/external-link-redirect";
import { initProfileStatus } from "../utils/profile-status";
import {
  initContentLightbox,
  initPhotosGallery,
  destroyAll,
} from "../utils/content-media";

let scrollbarInitialized = false;
function initCustomScrollbar() {
  if (scrollbarInitialized) return;
  scrollbarInitialized = true;
  const bodyElement = document.querySelector("body");
  if (!bodyElement) return;
  import("overlayscrollbars").then(({ OverlayScrollbars }) => {
    let mounted = false;
    const mount = () => {
      if (mounted) return;
      mounted = true;
      OverlayScrollbars(
        { target: bodyElement, cancel: { nativeScrollbarsOverlaid: true } },
        {
          scrollbars: {
            theme: "scrollbar-base scrollbar-auto py-1",
            autoHide: "scroll",
            autoHideDelay: 500,
            autoHideSuspend: false,
          },
          update: {
            debounce: {
              mutation: [0, 33],
              resize: null,
              event: [100, 250],
              env: [222, 666, true],
            },
          },
        },
      );
    };
    const runWhenIdle = (task: () => void): void => {
      if ("requestIdleCallback" in window) {
        window.requestIdleCallback(task, { timeout: 1500 });
      } else {
        task();
      }
    };
    const running = document
      .getAnimations()
      .filter(
        (a) =>
          a instanceof CSSAnimation &&
          (a.animationName === "fade-in-up" ||
            a.animationName === "slide-in-up"),
      );
    if (running.length > 0) {
      void Promise.all(
        running.map((a) => a.finished.catch(() => undefined)),
      ).then(() => runWhenIdle(mount));
      setTimeout(() => runWhenIdle(mount), 2000);
    } else {
      runWhenIdle(mount);
    }
  });
}

function removeOnloadAnimation(e: AnimationEvent) {
  const el = e.target as Element | null;
  if (!el) return;
  if (el.classList.contains("onload-animation")) {
    el.classList.remove("onload-animation");
  }
  if (
    el.id === "banner-title" ||
    el.id === "banner-subtitle-wrapper" ||
    el.id === "banner-links"
  ) {
    const style = (el as HTMLElement).style;
    style.opacity = "1";
    style.animation = "none";
  }
}
document.addEventListener("animationend", removeOnloadAnimation);
document.addEventListener("animationcancel", removeOnloadAnimation);

let localDay = new Date().toDateString();
let midnightTimer: number;
function syncLocalDay() {
  window.clearTimeout(midnightTimer);
  if (document.hidden) return;

  const now = new Date();
  const today = now.toDateString();
  if (today !== localDay) {
    localDay = today;
    // 只通知当前文档中的实例，避免常驻计时器持有 Swup 已移除的页面。
    document.querySelectorAll("[data-refresh-day]").forEach((node) => {
      node.dispatchEvent(new Event("ethereal:day-change"));
    });
  }

  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  midnightTimer = window.setTimeout(
    syncLocalDay,
    midnight.getTime() - now.getTime(),
  );
}

syncLocalDay();
document.addEventListener("visibilitychange", syncLocalDay);
window.addEventListener("pageshow", syncLocalDay);
window.addEventListener("focus", syncLocalDay);

function showBanner() {
  const revealBanners = (window as any).__etherealRevealBanners;
  if (typeof revealBanners === "function") {
    revealBanners();
    return;
  }
  document.querySelectorAll(".banner-reveal").forEach((banner) => {
    banner.classList.remove("opacity-0", "scale-105");
  });
}

function syncBannerOverlay() {
  const overlay = document.getElementById("banner-overlay");
  if (!overlay) return;
  // 横幅位于 Swup 容器外，首页分页也复用索引模板，不能按根路径判断标题层级。
  const title = overlay.querySelector("#banner-title");
  if (title) {
    const heading = title.querySelector("h1");
    const useHeading =
      document.getElementById("content-wrapper")?.dataset.bannerHeading ===
      "true";
    if (useHeading && !heading) {
      const next = document.createElement("h1");
      next.textContent = title.textContent;
      title.replaceChildren(next);
    } else if (!useHeading && heading) {
      heading.replaceWith(...heading.childNodes);
    }
  }
  if (overlay.style.display === "none") {
    overlay.style.display = "";
  }
  if (document.documentElement.classList.contains("home-switch")) {
    overlay.classList.add("banner-text-hidden");
    return;
  }
  const isHome = isHomePath();
  const wasHidden = overlay.classList.contains("banner-text-hidden");
  overlay.classList.toggle("banner-text-hidden", !isHome);
  if (isHome && wasHidden) {
    document.dispatchEvent(new CustomEvent("banner:visible"));
  }
}

let heroTitleRevealTimer = 0;
function revealBannerTitleOnSwitchEnd() {
  const overlay = document.getElementById("banner-overlay");
  if (!overlay || !isHomePath()) return;
  if (!overlay.classList.contains("banner-text-hidden")) return;
  const root = document.documentElement;
  root.classList.add("hero-title-revealing");
  void overlay.offsetWidth;
  overlay.classList.remove("banner-text-hidden");
  document.dispatchEvent(new CustomEvent("banner:visible"));
  window.clearTimeout(heroTitleRevealTimer);
  heroTitleRevealTimer = window.setTimeout(
    () => root.classList.remove("hero-title-revealing"),
    HERO_TITLE_REVEAL_WINDOW_MS,
  );
}

function showPageHeightExtend(): void {
  document.getElementById("page-height-extend")?.classList.remove("hidden");
}

function hidePageHeightExtend(): void {
  document.getElementById("page-height-extend")?.classList.add("hidden");
}

function setClickOutsideToClose(panel: string, ignores: string[]) {
  document.addEventListener("click", (event) => {
    const panelDom = document.getElementById(panel);
    const target = event.target;
    if (!panelDom || !(target instanceof Node)) return;
    for (const ignored of ignores) {
      const ignoredEl = document.getElementById(ignored);
      if (ignoredEl === target || ignoredEl?.contains(target)) return;
    }
    panelDom.classList.add("float-panel-closed");
  });
}

function restoreOriginalHistoryStateHandlers() {
  const originalHistory = (window as any).__etherealOriginalHistory;
  if (!originalHistory) return;
  if (originalHistory.pushState)
    window.history.pushState = originalHistory.pushState;
  if (originalHistory.replaceState)
    window.history.replaceState = originalHistory.replaceState;
}

// ── widget-layout 自定义元素（小组件折叠"更多"按钮）──
// 必须在全局无条件注册，不能依赖任何具体小组件的渲染位置，
// 否则公告等组件被 th:if 隐藏时，分类/标签等按钮会全部失效。
class WidgetLayoutElement extends HTMLElement {
  connectedCallback() {
    if (this.dataset.isCollapsed !== "true") return;
    const id = this.dataset.id;
    const btn = this.querySelector(".expand-btn");
    const wrapper = this.querySelector(`#${id}`);
    btn?.addEventListener("click", () => {
      wrapper?.classList.remove("collapsed");
      btn.classList.add("hidden");
    });
  }
}

if (!customElements.get("widget-layout")) {
  customElements.define("widget-layout", WidgetLayoutElement);
}

// ── table-of-contents 自定义元素（目录组件）──
// 与 widget-layout 同理：必须在全局无条件注册，不能依赖任何具体实例的渲染位置。
// TOC 在页面里有多个实例（左右侧栏目录槽位、两栏悬浮目录、移动端目录弹窗），
// 而侧栏实例会被 th:if 按 post.toc.position 配置移除；Astro 对组件脚本全页只输出
// 一次且落在第一个实例处，注册脚本随该实例被移除时，另一栏的 <table-of-contents>
// 永远不会 upgrade —— 表现为目录卡片整体空白（条目、"此文章无目录"占位都没有）。
class TableOfContents extends HTMLElement {
  tocEl: HTMLElement | null = null;
  visibleClass = "visible";
  mutationObserver?: MutationObserver;
  scrollHandler?: () => void;
  resizeHandler?: () => void;
  anchorNavTarget: HTMLElement | null = null;
  headings: HTMLElement[] = [];
  tocEntries: HTMLAnchorElement[] = [];
  active: boolean[] = [];
  activeIndicator: HTMLElement | null = null;

  connectedCallback() {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", this.refresh);
    } else {
      this.refresh();
    }
  }

  disconnectedCallback() {
    this.mutationObserver?.disconnect();
    this.removeWindowListeners();
    this.tocEl?.removeEventListener("click", this.handleAnchorClick);
    document.removeEventListener("DOMContentLoaded", this.refresh);
  }

  refresh = () => {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (!this.isConnected) return;
        if (!this.init()) {
          window.setTimeout(() => this.isConnected && this.init(), 80);
        }
      }),
    );
  };

  reset() {
    this.mutationObserver?.disconnect();
    this.removeWindowListeners();
    this.tocEl?.removeEventListener("click", this.handleAnchorClick);
    this.querySelectorAll("[data-toc-entry]").forEach((entry) =>
      entry.remove(),
    );
    this.headings = [];
    this.tocEntries = [];
    this.active = [];
    this.anchorNavTarget = null;
    this.activeIndicator = this.querySelector("[data-toc-indicator]");
    this.activeIndicator?.setAttribute("style", "opacity: 0");
    this.querySelector("[data-toc-empty]")?.classList.add("hidden");
  }

  removeWindowListeners() {
    if (this.scrollHandler) {
      window.removeEventListener("scroll", this.scrollHandler);
      this.scrollHandler = undefined;
    }
    if (this.resizeHandler) {
      window.removeEventListener("resize", this.resizeHandler);
      this.resizeHandler = undefined;
    }
  }

  init() {
    this.reset();
    const content = document.querySelector<HTMLElement>("#content, .custom-md");
    const scrollParent = this.closest("[data-toc-scroll]");
    this.tocEl =
      scrollParent instanceof HTMLElement
        ? scrollParent
        : document.getElementById("toc-inner-wrapper");
    if (!content || !this.tocEl) {
      return false;
    }

    this.mutationObserver = new MutationObserver(() => {
      if (!this.headings.length) this.refresh();
    });
    this.mutationObserver.observe(content, {
      childList: true,
      subtree: true,
    });

    const allHeadings = Array.from(
      content.querySelectorAll<HTMLElement>("h1, h2, h3, h4, h5, h6"),
    ).filter((heading) => heading.textContent?.trim());
    const maxDepth = Math.max(1, Number(this.dataset.maxDepth || "4"));
    const minDepth = allHeadings.length
      ? Math.min(
          ...allHeadings.map((heading) => Number(heading.tagName.substring(1))),
        )
      : 1;
    this.headings = allHeadings.filter(
      (heading) => Number(heading.tagName.substring(1)) < minDepth + maxDepth,
    );
    this.active = this.headings.map(() => false);

    if (!this.headings.length) {
      const emptyEl = this.querySelector<HTMLElement>("[data-toc-empty]");
      if (emptyEl) {
        emptyEl.textContent = this.dataset.emptyText || "此文章无目录";
        emptyEl.classList.remove("hidden");
      }
      return true;
    }
    this.querySelector("[data-toc-empty]")?.classList.add("hidden");

    this.tocEl.addEventListener("click", this.handleAnchorClick, {
      capture: true,
    });
    const fragment = document.createDocumentFragment();
    this.headings.forEach((heading, index) => {
      if (!heading.id) {
        heading.id = `heading-${index}`;
      }

      const depth = Number(heading.tagName.substring(1));
      const title = heading.textContent?.trim() || "";
      const link = document.createElement("a");
      link.dataset.tocEntry = "true";
      link.href = `#${heading.id}`;
      link.className =
        "px-2 flex gap-2 relative transition-all duration-(--toc-transition-duration) w-full min-h-9 rounded-xl hover:bg-(--toc-btn-hover) hover:pl-3 active:bg-(--toc-btn-active) py-2";
      if (this.closest(".layout-three-column")) {
        link.style.marginLeft = "0.75rem";
        link.style.marginRight = "0.75rem";
        link.style.width = "calc(100% - 1.5rem)";
      }
      link.innerHTML = `
        <div class="transition w-5 h-5 shrink-0 rounded-lg text-xs flex items-center justify-center font-bold ${
          depth === minDepth ? "bg-(--toc-badge-bg) text-(--btn-content)" : ""
        } ${depth === minDepth + 1 ? "ml-4" : ""} ${depth >= minDepth + 2 ? "ml-8" : ""}">
          ${depth === minDepth ? String(index + 1) : ""}
          ${depth === minDepth + 1 ? '<div class="transition w-2 h-2 rounded-[0.1875rem] bg-(--toc-badge-bg)"></div>' : ""}
          ${depth >= minDepth + 2 ? '<div class="transition w-1.5 h-1.5 rounded-sm bg-black/5 dark:bg-white/10"></div>' : ""}
        </div>
        <div class="toc-title transition duration-(--toc-transition-duration) text-sm ${depth >= minDepth + 2 ? "text-30" : "text-50"}"></div>
      `;
      const titleEl = link.querySelector(".toc-title");
      if (titleEl) {
        titleEl.textContent = title;
      }
      fragment.appendChild(link);
      this.tocEntries.push(link);
    });
    this.insertBefore(fragment, this.activeIndicator);

    // 高亮更新由 scroll/resize 的 rAF 节流驱动；读 rect 与写 class 的顺序由
    // toggleActiveHeading 保证（先读后写，避免 layout thrash）。勿改用
    // IntersectionObserver：isIntersecting 是「与视口相交」而非「顶边越过 96px 线」，
    // 集合取 max 会指向视口底部标题，与原 currentHeadingIndex 语义不等价（曾引入该方案后回退）
    let scrollTicking = false;
    this.scrollHandler = () => {
      if (scrollTicking) return;
      scrollTicking = true;
      requestAnimationFrame(() => {
        scrollTicking = false;
        if (document.documentElement.classList.contains("toc-not-ready")) {
          return;
        }
        this.updateActiveByScroll();
      });
    };
    this.resizeHandler = () => {
      if (document.documentElement.classList.contains("toc-not-ready")) {
        return;
      }
      this.updateActiveByScroll();
    };
    window.addEventListener("scroll", this.scrollHandler, { passive: true });
    window.addEventListener("resize", this.resizeHandler);
    this.updateActiveByScroll();
    return true;
  }

  update() {
    requestAnimationFrame(() => {
      this.toggleActiveHeading();
      this.scrollToActiveHeading();
    });
  }

  toggleActiveHeading() {
    let min = this.active.length;
    let max = -1;
    for (let i = 0; i < this.active.length; i++) {
      if (this.active[i]) {
        min = Math.min(min, i);
        max = Math.max(max, i);
      }
    }

    if (min > max || !this.tocEl || !this.activeIndicator) {
      this.activeIndicator?.setAttribute("style", "opacity: 0");
      for (let i = 0; i < this.active.length; i++) {
        this.tocEntries[i]?.classList.remove(this.visibleClass);
      }
      return;
    }

    const parentOffset = this.getBoundingClientRect().top;
    const top = this.tocEntries[min].getBoundingClientRect().top - parentOffset;
    const bottom =
      this.tocEntries[max].getBoundingClientRect().bottom - parentOffset;
    this.activeIndicator.setAttribute(
      "style",
      `top: ${top}px; height: ${bottom - top}px`,
    );
    for (let i = 0; i < this.active.length; i++) {
      this.tocEntries[i]?.classList.toggle(this.visibleClass, this.active[i]);
    }
  }

  scrollToActiveHeading() {
    if (this.anchorNavTarget || !this.tocEl) return;
    const activeHeading = this.querySelectorAll<HTMLElement>(
      `.${this.visibleClass}`,
    );
    if (!activeHeading.length) return;

    const topmost = activeHeading[0];
    const bottommost = activeHeading[activeHeading.length - 1];
    const tocHeight = this.tocEl.clientHeight;
    const scrollTop = this.tocEl.scrollTop;
    const tocTop = this.tocEl.getBoundingClientRect().top;
    const topOffset = topmost.getBoundingClientRect().top - tocTop + scrollTop;
    const bottomOffset =
      bottommost.getBoundingClientRect().bottom - tocTop + scrollTop;
    const top =
      bottomOffset - topOffset < 0.9 * tocHeight
        ? topOffset - 32
        : bottomOffset - tocHeight * 0.8;
    this.tocEl.scrollTo({
      top,
      left: 0,
      behavior: "smooth",
    });
  }

  handleAnchorClick = (event: Event) => {
    const anchor = event
      .composedPath()
      .find((element) => element instanceof HTMLAnchorElement);
    if (!(anchor instanceof HTMLAnchorElement)) return;

    const id = decodeURIComponent(anchor.hash?.substring(1));
    this.anchorNavTarget =
      this.headings.find((heading) => heading.id === id) || null;
    const activeIndex = this.headings.findIndex((heading) => heading.id === id);
    if (activeIndex >= 0) {
      this.active = this.tocEntries.map((_, index) => index === activeIndex);
      this.update();
    }
  };

  currentHeadingIndex() {
    if (!this.headings.length) return -1;

    const offset = 96;
    let activeIndex = 0;
    for (let index = 0; index < this.headings.length; index++) {
      if (this.headings[index].getBoundingClientRect().top <= offset) {
        activeIndex = index;
      } else {
        break;
      }
    }

    return activeIndex;
  }

  updateActiveByScroll = () => {
    const activeIndex = this.currentHeadingIndex();
    if (activeIndex < 0) return;

    const active = this.tocEntries.map((_, index) => index === activeIndex);
    if (active.every((value, index) => value === this.active[index])) {
      return;
    }
    if (
      this.anchorNavTarget &&
      this.anchorNavTarget.getBoundingClientRect().top <= 100
    ) {
      this.anchorNavTarget = null;
    }
    this.active = active;
    this.update();
  };
}

if (!customElements.get("table-of-contents")) {
  customElements.define("table-of-contents", TableOfContents);
}

function shouldHandoffToBrowser(html: string, containers: unknown): boolean {
  if (!Array.isArray(containers) || containers.length === 0) return false;
  const ids = containers.map((selector) =>
    typeof selector === "string" && /^#[A-Za-z][\w-]*$/.test(selector)
      ? selector.slice(1)
      : "",
  );
  if (ids.some((id) => !id)) return false;
  return ids.some((id) => !html.includes(id));
}

function isDifferentDocumentLanguage(
  root: HTMLElement,
  targetRoot: HTMLElement,
): boolean {
  const rootPlugin = root.dataset.multilingual === "true";
  const targetPlugin = targetRoot.dataset.multilingual === "true";
  if (rootPlugin || targetPlugin) {
    return (
      rootPlugin !== targetPlugin ||
      (targetRoot.dataset.pluginLanguage || "") !==
        (root.dataset.pluginLanguage || "")
    );
  }
  return (
    targetRoot.getAttribute("lang") !== root.getAttribute("lang") ||
    (targetRoot.getAttribute("dir") || "ltr") !==
      (root.getAttribute("dir") || "ltr")
  );
}

const SIDEBAR_TOC_SELECTOR =
  "#sidebar table-of-contents, #right-sidebar table-of-contents";

function setupSwup() {
  if ((window as any).__etherealSwupHandlersBound) return;
  (window as any).__etherealSwupHandlersBound = true;

  window.swup.hooks.on(
    "page:load",
    (
      visit: {
        abort?: () => void;
        to?: { url?: string; hash?: string };
        history?: { popstate?: boolean };
      },
      args: { page?: { html?: string } },
    ) => {
      const swup = window.swup as {
        options?: { containers?: unknown; skipPopStateHandling?: unknown };
        navigating?: boolean;
        onVisitEnd?: unknown;
      };
      const options = swup.options;
      const html = args?.page?.html;
      if (typeof html !== "string") return;
      if (!shouldHandoffToBrowser(html, options?.containers)) {
        const targetDoc = new DOMParser().parseFromString(html, "text/html");
        const targetRoot = targetDoc.documentElement;
        if (
          !isDifferentDocumentLanguage(document.documentElement, targetRoot)
        ) {
          if (targetRoot.getAttribute("lang")) {
            document.documentElement.setAttribute(
              "lang",
              targetRoot.getAttribute("lang")!,
            );
          }
          if (targetRoot.getAttribute("dir")) {
            document.documentElement.setAttribute(
              "dir",
              targetRoot.getAttribute("dir")!,
            );
          }
          const nextSlot = targetDoc.querySelector(
            "[data-language-switcher-slot]",
          );
          const currentSlot = document.querySelector(
            "[data-language-switcher-slot]",
          );
          if (nextSlot && currentSlot) {
            currentSlot.replaceChildren(
              ...Array.from(nextSlot.childNodes, (node) =>
                document.importNode(node, true),
              ),
            );
          }
          return;
        }
      }
      const target = `${visit.to?.url ?? ""}${visit.to?.hash ?? ""}`;
      if (!target) return;
      visit.abort?.();
      swup.navigating = false;
      swup.onVisitEnd = undefined;
      document.documentElement.classList.remove(
        "is-changing",
        "is-animating",
        "is-leaving",
        "is-rendering",
        "home-switch",
        "toc-not-ready",
      );
      hidePageHeightExtend();
      if (visit.history?.popstate) {
        window.location.replace(target);
        return;
      }
      // 点击场景：swup 已为本轮 visit pushState 了一条属于本文档的目标占位条目，直接
      // 真实跳转会串错条目链 —— 回退只回退地址、不恢复文档（Chrome 实测）。必须先
      // history.back() 撤掉它再跳；这步的 popstate 要临时屏蔽 swup 接管，免得它白拉一次。
      const originalSkip = options?.skipPopStateHandling;
      const restoreSkip = () => {
        if (options) options.skipPopStateHandling = originalSkip;
      };
      if (options) options.skipPopStateHandling = () => true;
      const fallback = window.setTimeout(() => {
        restoreSkip();
        window.location.assign(target);
      }, 200);
      window.addEventListener(
        "popstate",
        () => {
          window.clearTimeout(fallback);
          restoreSkip();
          window.location.assign(target);
        },
        { once: true },
      );
      window.history.back();
    },
  );

  // 勿在点击时改 --content-delay：它被全部入场动画的 animation-delay 消费，改动会重算
  // 已完成动画的延迟（方向依赖的重启风险，且单向永不恢复）——保持 150ms 默认错落。
  window.swup.hooks.on("content:replace", initCustomScrollbar);
  window.swup.hooks.on("content:replace", destroyAll, { before: true });
  function isFullscreenMode(): boolean {
    return document.documentElement.dataset.bannerDisplay === "fullscreen";
  }
  window.swup.hooks.on(
    "animation:out:start",
    (visit: { history?: { popstate?: boolean }; to?: { hash?: string } }) => {
      const root = document.documentElement;
      const bannerMoves = document.body.classList.contains("enable-banner");
      const switching = isHomeSwitching();
      if (!bannerMoves || !isFullscreenMode()) {
        root.classList.remove("home-switch");
      } else {
        root.classList.toggle("home-switch", switching);
      }
      if (!visit?.history?.popstate && !visit?.to?.hash && bannerMoves) {
        if (switching && window.scrollY > 0) showPageHeightExtend();
        else hidePageHeightExtend();
      }
    },
  );
  window.swup.hooks.on(
    "content:replace",
    () => {
      if (
        document.documentElement.classList.contains("is-changing") &&
        isFullscreenMode()
      ) {
        syncHomeClass();
      }
    },
    { before: true },
  );
  window.swup.hooks.on("animation:in:end", () => {
    document.documentElement.classList.remove("home-switch");
    revealBannerTitleOnSwitchEnd();
  });
  // 勿恢复「换页寄存右栏音乐播放器」：侧栏已是普通节点、播放器不再被换页替换；寄存后
  // 原位置查不到，归还分支会走 remove()。
  window.swup.hooks.on("content:replace", () => {
    document
      .querySelectorAll(SIDEBAR_TOC_SELECTOR)
      .forEach((toc) =>
        (toc as HTMLElement & { refresh?: () => void }).refresh?.(),
      );
    window.__etherealTocPopup?.close?.();
    updateTocBtnVisibility();
  });
  window.swup.hooks.on("page:view", () => {
    syncLocalDay();
    syncHomeClass();
    syncBannerOverlay();
    void initContentLightbox();
    void initPhotosGallery();
    showBanner();
    scrollFunction();
    initLegacyAdmonitions();
    initExternalLinkRedirect();
  });
  let needsScrollWait = false;
  const releaseTocNotReady = () => {
    document.documentElement.classList.remove("toc-not-ready");
  };
  // 撑高（#page-height-extend）的收起：必须等滚动回顶后再隐藏——横幅模式
  // visit:end（约 200ms）远早于锁步回顶结束（--dur-banner），提前收起会让
  // 文档高度骤降、滚动位置被浏览器钳制（反而制造抖动）。回顶信号：锁步结束 /
  // 原生平滑结束都会派发 scrollend（幂等；不支持的浏览器走 visit:end 的 2s 兜底）
  const hidePageHeightExtendWhenAtTop = () => {
    if (window.scrollY > 0) return;
    hidePageHeightExtend();
  };
  window.swup.hooks.on("scroll:end", () => {
    if (needsScrollWait) releaseTocNotReady();
  });
  window.addEventListener("scrollend", () => {
    if (needsScrollWait) releaseTocNotReady();
    hidePageHeightExtendWhenAtTop();
  });

  window.swup.hooks.on(
    "visit:start",
    (visit: {
      scroll?: { animate?: boolean };
      to?: { hash?: string };
      history?: { popstate?: boolean };
    }) => {
      restoreOriginalHistoryStateHandlers();
      cancelLockstepScrollToTop();
      document.documentElement.classList.add("swup-visited");
      document.documentElement.classList.add("toc-not-ready");
      needsScrollWait =
        !visit?.history?.popstate && !visit?.to?.hash && window.scrollY > 0;
      if (!visit?.history?.popstate && !visit?.to?.hash && visit?.scroll) {
        visit.scroll.animate = false;
        hidePageHeightExtend();
      } else {
        showPageHeightExtend();
      }
    },
  );
  window.swup.hooks.replace(
    "content:scroll",
    (
      visit: {
        scroll?: { animate?: boolean };
        to?: { hash?: string };
        history?: { popstate?: boolean };
      },
      _args: unknown,
      defaultHandler?: (visit: unknown, args: unknown) => void,
    ) => {
      if (!visit?.history?.popstate && !visit?.to?.hash) {
        const lockstep =
          document.documentElement.classList.contains("home-switch") ||
          (document.body.classList.contains("enable-banner") &&
            isHomeSwitching());
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            if (lockstep) lockstepScrollToTop();
            else window.scrollTo({ top: 0, behavior: "smooth" });
          }),
        );
        return;
      }
      const SCROLL_OWNER_TTL_MS = 2000;
      const scrollOwner = document.documentElement.dataset.scrollOwner;
      if (scrollOwner) {
        delete document.documentElement.dataset.scrollOwner;
        if (Date.now() - Number(scrollOwner) < SCROLL_OWNER_TTL_MS) return;
      }
      defaultHandler?.(visit, _args);
    },
  );
  window.swup.hooks.on("visit:end", () => {
    setTimeout(() => {
      if (needsScrollWait) {
        hidePageHeightExtendWhenAtTop();
      } else {
        hidePageHeightExtend();
        releaseTocNotReady();
      }
    }, SWUP_VISIT_END_DELAY);
    if (needsScrollWait) {
      setTimeout(() => {
        releaseTocNotReady();
        hidePageHeightExtend();
      }, SWUP_SCROLL_END_FALLBACK_MS);
    }
  });
}

function updateTocBtnVisibility() {
  const btn = document.getElementById("back-to-toc-btn");
  if (!btn) return;
  const hasTocWidget = !!document.querySelector("#toc-popup table-of-contents");
  const floatingToc = document.getElementById("toc-wrapper");
  const sideTocs = document.querySelectorAll(SIDEBAR_TOC_SELECTOR);
  const hasVisibleToc = !!(
    (floatingToc && floatingToc.offsetParent) ||
    Array.from(sideTocs).some((toc) => (toc as HTMLElement).offsetParent)
  );
  const show = hasTocWidget && !hasVisibleToc;
  btn.classList.toggle("hide", !show);
  if (!show) {
    window.__etherealTocPopup?.close?.();
  }
  window.__etherealFloatingControlsReposition?.();
}

function init() {
  syncHomeClass();
  // 首次同步完成：恢复 wave 平滑过渡（加载早期被 html:not(.page-ready) 抑制，
  // 避免 syncHomeClass 首次设置 transform 时产生 700ms 条带位移）。必须双 rAF
  // 延迟：同帧加 page-ready 会让渲染时过渡仍生效（transform 与 class 同帧提交）。
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.documentElement.classList.add("page-ready");
    });
  });
  setTheme(getStoredTheme());
  setHue(getHue());
  initCustomScrollbar();
  showBanner();
  initLegacyAdmonitions();
  updateTocBtnVisibility();
}

setClickOutsideToClose("display-setting", [
  "display-setting",
  "display-settings-switch",
]);
setClickOutsideToClose("search-panel", [
  "search-panel",
  "search-bar",
  "search-switch",
]);

if (!(window as any).__etherealScrollDown) {
  (window as any).__etherealScrollDown = scrollDownToContent;
}

init();
void initContentLightbox();
void initPhotosGallery();

if (window?.swup?.hooks) {
  setupSwup();
} else {
  document.addEventListener("swup:enable", setupSwup);
}

scrollFunction();
initExternalLinkRedirect();
initProfileStatus();
window.addEventListener("resize", updateTocBtnVisibility);
