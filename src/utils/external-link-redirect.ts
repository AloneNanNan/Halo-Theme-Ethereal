import { getThemeConfig } from "./theme-config";
import type { ExternalLink } from "../types/config";
import { lockPageScroll, unlockPageScroll } from "./scroll-lock";
import { splitGraphemes } from "./text-graphemes";

const t =
  window.__etherealI18n ?? ((_key: string, fallback: string) => fallback);
function fmt(msg: string, ...args: (string | number)[]): string {
  return String(msg).replace(/\{(\d+)\}/g, (m, i) =>
    args[+i] != null ? String(args[+i]) : m,
  );
}

let extLinkInited = false;

function getConfig(): ExternalLink | null {
  return (getThemeConfig()?.external_link as ExternalLink) || null;
}

function isWhitelisted(hostname: string, list?: string): boolean {
  if (!list || !hostname) return false;
  if (
    !/^([a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/.test(
      hostname,
    ) &&
    hostname !== "localhost"
  ) {
    return false;
  }
  return list.split("\n").some((line) => {
    const p = line.trim();
    if (!p) return false;
    if (p === hostname) return true;
    if (p.startsWith("*.")) {
      const d = p.slice(2);
      return hostname === d || hostname.endsWith("." + d);
    }
    return false;
  });
}

function svgEl(tag: string, attrs: Record<string, string>): SVGElement {
  const svgNs = "http://www.w3.org/2000/svg";
  const node = document.createElementNS(svgNs, tag);
  for (const [key, value] of Object.entries(attrs)) {
    node.setAttribute(key, value);
  }
  return node;
}

function buildGlobeIcon(): SVGSVGElement {
  const svg = svgEl("svg", {
    width: "14",
    height: "14",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2",
  }) as SVGSVGElement;
  svg.style.flexShrink = "0";
  svg.appendChild(svgEl("circle", { cx: "12", cy: "12", r: "10" }));
  svg.appendChild(svgEl("line", { x1: "2", y1: "12", x2: "22", y2: "12" }));
  svg.appendChild(
    svgEl("path", {
      d: "M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z",
    }),
  );
  return svg;
}

function buildCloseIcon(): SVGSVGElement {
  const svg = svgEl("svg", {
    width: "15",
    height: "15",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2",
  }) as SVGSVGElement;
  svg.appendChild(svgEl("line", { x1: "18", y1: "6", x2: "6", y2: "18" }));
  svg.appendChild(svgEl("line", { x1: "6", y1: "6", x2: "18", y2: "18" }));
  return svg;
}

function buildArrowIcon(): SVGSVGElement {
  const svg = svgEl("svg", {
    width: "15",
    height: "15",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2",
  }) as SVGSVGElement;
  svg.appendChild(svgEl("line", { x1: "5", y1: "12", x2: "19", y2: "12" }));
  svg.appendChild(svgEl("polyline", { points: "12 5 19 12 12 19" }));
  return svg;
}

function buildModal(): HTMLElement {
  const modal = document.createElement("div");
  modal.id = "ext-link-modal";

  const backdrop = document.createElement("div");
  backdrop.id = "ext-link-backdrop";
  modal.appendChild(backdrop);

  const card = document.createElement("div");
  card.id = "ext-link-card";

  const avatar = document.createElement("div");
  avatar.className = "ext-avatar";
  card.appendChild(avatar);

  const title = document.createElement("div");
  title.className = "ext-title";
  title.textContent = t("external_link.title", "即将离开本站");
  card.appendChild(title);

  const desc = document.createElement("div");
  desc.className = "ext-desc";
  card.appendChild(desc);

  const site = document.createElement("div");
  site.className = "ext-site";
  card.appendChild(site);

  const urlBox = document.createElement("div");
  urlBox.className = "ext-url-box";
  urlBox.appendChild(buildGlobeIcon());
  const urlText = document.createElement("span");
  urlText.className = "ext-url-text";
  urlBox.appendChild(urlText);
  const copyBtn = document.createElement("button");
  copyBtn.className = "ext-copy";
  copyBtn.id = "ext-copy-btn";
  copyBtn.title = t("common.copy", "复制");
  const copyIcon = document.createElement("span");
  copyIcon.className = "icon-[material-symbols--content-copy-outline-rounded]";
  copyIcon.style.cssText = "font-size:13px;line-height:1";
  copyBtn.appendChild(copyIcon);
  copyBtn.appendChild(document.createTextNode(t("common.copy", "复制")));
  urlBox.appendChild(copyBtn);
  card.appendChild(urlBox);

  const progressBar = document.createElement("div");
  progressBar.className = "ext-progress-bar";
  progressBar.id = "ext-progress-bar";
  progressBar.style.display = "none";
  const progressFill = document.createElement("div");
  progressFill.className = "ext-progress-fill";
  progressFill.id = "ext-progress-fill";
  progressBar.appendChild(progressFill);
  card.appendChild(progressBar);

  const btns = document.createElement("div");
  btns.className = "ext-btns";
  const backBtn = document.createElement("button");
  backBtn.className = "ext-btn-back group";
  backBtn.id = "ext-btn-back";
  backBtn.appendChild(buildCloseIcon());
  backBtn.appendChild(document.createTextNode(t("external_link.back", "返回")));
  btns.appendChild(backBtn);
  const goBtn = document.createElement("button");
  goBtn.className = "ext-btn-go group";
  goBtn.id = "ext-btn-go";
  goBtn.appendChild(
    document.createTextNode(t("external_link.continue", "继续访问")),
  );
  goBtn.appendChild(buildArrowIcon());
  btns.appendChild(goBtn);
  card.appendChild(btns);

  const countdown = document.createElement("div");
  countdown.className = "ext-countdown";
  countdown.id = "ext-countdown";
  countdown.style.display = "none";
  card.appendChild(countdown);

  modal.appendChild(card);
  return modal;
}

function createOrUpdateModal(targetUrl: string) {
  const config = getConfig();
  const delay = config?.redirect_delay ?? 5;
  const openNew = config?.open_new_window ?? false;
  const rawAvatar = config?.avatar;
  const avatarUrl =
    typeof rawAvatar === "string" && /^https?:\/\//i.test(rawAvatar)
      ? rawAvatar
      : "";
  const urlChars = splitGraphemes(targetUrl);
  const displayUrl =
    urlChars.length > 70 ? urlChars.slice(0, 70).join("") + "..." : targetUrl;

  let siteName = "";
  try {
    siteName = new URL(targetUrl).hostname;
  } catch {
    siteName = targetUrl;
  }

  let modal = document.getElementById("ext-link-modal") as HTMLElement | null;
  if (!modal) {
    modal = buildModal();
    document.body.appendChild(modal);
    bindStaticListeners(modal);
  }

  const siteEl = modal.querySelector(".ext-site");
  if (siteEl) siteEl.textContent = siteName;
  const urlText = modal.querySelector(".ext-url-text");
  if (urlText) urlText.textContent = displayUrl;
  const descEl = modal.querySelector(".ext-desc");
  if (descEl)
    descEl.textContent =
      config?.redirect_prompt ||
      "您即将访问外部链接，请注意保护个人隐私和信息安全";
  const copyBtn = modal.querySelector<HTMLButtonElement>("#ext-copy-btn");
  if (copyBtn) copyBtn.setAttribute("data-copy-text", targetUrl);

  const avatarEl = modal.querySelector(".ext-avatar");
  if (avatarEl) {
    avatarEl.textContent = "";
    if (avatarUrl) {
      const img = document.createElement("img");
      img.src = avatarUrl;
      img.alt = "";
      avatarEl.appendChild(img);
    } else {
      const icon = document.createElement("span");
      icon.className = "icon-[material-symbols--open-in-new-rounded]";
      icon.style.fontSize = "28px";
      avatarEl.appendChild(icon);
    }
  }

  const countdownEl = modal.querySelector<HTMLElement>("#ext-countdown");
  const progressBar = modal.querySelector<HTMLElement>("#ext-progress-bar");
  const progressFill = modal.querySelector<HTMLElement>("#ext-progress-fill");
  if (countdownEl)
    countdownEl.textContent = fmt(
      t("external_link.auto_redirect", "Auto redirect in {0} seconds"),
      delay,
    );
  if (countdownEl) countdownEl.style.display = delay > 0 ? "block" : "none";
  if (progressBar) progressBar.style.display = delay > 0 ? "block" : "none";
  if (progressFill) {
    progressFill.style.transition = "none";
    progressFill.style.width = "100%";
    requestAnimationFrame(() => {
      progressFill.style.transition = `width ${delay}s linear`;
      progressFill.style.width = "0%";
    });
  }

  setupModalBehavior(modal, targetUrl, delay, openNew);
}

let staticListenersBound = false;
function bindStaticListeners(modal: HTMLElement) {
  if (staticListenersBound) return;
  staticListenersBound = true;

  modal.addEventListener("click", function (e) {
    const copyBtn = (e.target as HTMLElement).closest<HTMLButtonElement>(
      "#ext-copy-btn",
    );
    if (!copyBtn) return;
    const text = copyBtn.getAttribute("data-copy-text");
    if (!text) return;
    const icon = copyBtn.querySelector("span:first-child");
    const label = copyBtn.querySelector(
      "span:last-child",
    ) as HTMLElement | null;
    if (icon) icon.className = "icon-[material-symbols--check-rounded]";
    if (label) {
      label.style.cssText = "";
      label.textContent = t("external_link.copied", "已复制");
    }
    copyBtn.style.color = "var(--primary)";
    copyBtn.disabled = true;
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setTimeout(() => {
          if (icon)
            icon.className =
              "icon-[material-symbols--content-copy-outline-rounded]";
          if (label) label.textContent = t("common.copy", "复制");
          copyBtn.style.color = "";
          copyBtn.disabled = false;
        }, 2000);
      })
      .catch(() => {
        console.warn("[ExternalLink] Clipboard write failed");
        setTimeout(() => {
          if (icon)
            icon.className =
              "icon-[material-symbols--content-copy-outline-rounded]";
          if (label) label.textContent = t("common.copy", "复制");
          copyBtn.style.color = "";
          copyBtn.disabled = false;
        }, 2000);
      });
  });

  modal.querySelector("#ext-btn-back")?.addEventListener("click", () => {
    closeModal(modal);
  });

  modal.querySelector("#ext-link-backdrop")?.addEventListener("click", () => {
    closeModal(modal);
  });
}

let activeTimer: ReturnType<typeof setInterval> | null = null;
function clearActiveTimer() {
  if (activeTimer) {
    clearInterval(activeTimer);
    activeTimer = null;
  }
}

function closeModal(modal: HTMLElement) {
  clearActiveTimer();
  unlockPageScroll();
  const card = modal.querySelector<HTMLElement>("#ext-link-card");
  const backdrop = modal.querySelector<HTMLElement>("#ext-link-backdrop");
  if (card) {
    card.style.transition = "opacity .15s ease, transform .15s ease";
    card.style.opacity = "0";
    card.style.transform = "translateY(8px) scale(.98)";
  }
  if (backdrop) {
    backdrop.style.transition = "opacity .15s ease";
    backdrop.style.opacity = "0";
  }
  setTimeout(() => {
    if (modal.parentElement) {
      modal.style.display = "none";
    }
  }, 150);
}

function setupModalBehavior(
  modal: HTMLElement,
  targetUrl: string,
  delay: number,
  openNew: boolean,
) {
  let dismissed = false;
  clearActiveTimer();

  modal.style.display = "";
  lockPageScroll();

  const card = modal.querySelector<HTMLElement>("#ext-link-card");
  const backdrop = modal.querySelector<HTMLElement>("#ext-link-backdrop");
  if (card) {
    card.style.opacity = "1";
    card.style.transform = "translateY(0) scale(1)";
  }
  if (backdrop) {
    backdrop.style.opacity = "1";
  }

  function goToTarget() {
    if (dismissed) return;
    dismissed = true;
    clearActiveTimer();
    if (openNew) {
      window.open(targetUrl, "_blank", "noopener,noreferrer");
    } else {
      window.location.href = targetUrl;
    }
    modal.style.display = "none";
    unlockPageScroll();
  }

  const goBtn = modal.querySelector<HTMLElement>("#ext-btn-go");
  if (goBtn) {
    const newGoBtn = goBtn.cloneNode(true) as HTMLElement;
    goBtn.parentNode?.replaceChild(newGoBtn, goBtn);
    newGoBtn.addEventListener("click", (e) => {
      e.preventDefault();
      goToTarget();
    });
  }

  if (delay > 0) {
    let remaining = delay;
    const totalDelay = delay;
    const countdownEl = modal.querySelector<HTMLElement>("#ext-countdown");
    const progressFill = modal.querySelector<HTMLElement>("#ext-progress-fill");
    const progressBar = modal.querySelector<HTMLElement>("#ext-progress-bar");
    if (countdownEl) countdownEl.style.display = "block";
    if (progressBar) progressBar.style.display = "block";
    if (countdownEl)
      countdownEl.textContent = fmt(
        t("external_link.auto_redirect", "Auto redirect in {0} seconds"),
        remaining,
      );
    if (progressFill) {
      progressFill.style.transition = "none";
      progressFill.style.width = "100%";
      requestAnimationFrame(() => {
        progressFill.style.transition = `width ${totalDelay}s linear`;
        progressFill.style.width = "0%";
      });
    }
    function tick() {
      remaining--;
      if (remaining <= 0) {
        goToTarget();
      } else {
        if (countdownEl)
          countdownEl.textContent = fmt(
            t("external_link.auto_redirect", "Auto redirect in {0} seconds"),
            remaining,
          );
      }
    }
    activeTimer = setInterval(tick, 1000);
  }
}

export function initExternalLinkRedirect() {
  if (extLinkInited) return;
  extLinkInited = true;

  document.addEventListener(
    "click",
    (e) => {
      const config = getConfig();
      if (!config?.enable_redirect) return;

      const path = e.composedPath();
      const anchor = path.find(
        (el) =>
          el instanceof Element &&
          (el.tagName === "A" || el.tagName === "AREA"),
      ) as Element | undefined;
      if (!anchor) return;

      if (anchor.hasAttribute("download")) return;

      const href =
        anchor.getAttribute("href") || anchor.getAttribute("xlink:href");
      if (!href) return;

      let url: URL;
      try {
        url = new URL(href, window.location.origin);
      } catch {
        return;
      }

      if (url.protocol !== "http:" && url.protocol !== "https:") {
        if (
          url.protocol === "javascript:" ||
          url.protocol === "data:" ||
          url.protocol === "vbscript:" ||
          url.protocol === "file:"
        ) {
          e.preventDefault();
          e.stopPropagation();
        }
        return;
      }

      const hostname = url.hostname;
      if (!hostname || hostname === window.location.hostname) return;
      if (isWhitelisted(hostname, config.whitelist)) return;

      e.preventDefault();
      e.stopPropagation();
      createOrUpdateModal(href);
    },
    true,
  );
}
