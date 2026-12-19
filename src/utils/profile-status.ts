/**
 * 个人简介小组件「在线状态」：状态值存在主题全局配置（sidebar.profile.statusSettings），
 * 服务端渲染——切换后当前页立即更新、其他访客刷新可见。交互：悬停表情显示气泡；点击弹
 * 模态框（先 GET 探测登录态，访客 401/403 提示无权限）；PUT 是整体替换，必须先 GET 完整
 * 配置、改字段、再 PUT，避免冲掉其它后台配置。
 * ⚠️ 新增/修改状态需同步 4 处：settings.yaml、Profile.astro（th:case）、本文件
 * STATUS_OPTIONS、src/types/config.ts。
 */

import { getThemeConfig, setThemeConfig } from "./theme-config";
import { lockPageScroll, unlockPageScroll } from "./scroll-lock";
import { splitGraphemes } from "./text-graphemes";

const t =
  window.__etherealI18n ?? ((_key: string, fallback: string) => fallback);

export interface StatusOption {
  key: string;
  label: string;
  defaultText: string;
  iconClass: string;
  colorClass: string;
  animClass: string;
}

/**
 * 状态集合：与 settings.yaml / Profile.astro 服务端渲染保持一致。
 * 图标使用 MingCute 图标集（圆润现代，Apache 2.0），配合 status-* 微动效类实现轻量动态效果。
 * ⚠️ 加/改状态必须同步上述 4 处，漏改会导致显示不一致。
 */
export const STATUS_OPTIONS: StatusOption[] = [
  {
    key: "online",
    label: "在线",
    defaultText: "在线中",
    iconClass: "icon-[mingcute--leaf-fill]",
    colorClass: "text-green-500",
    animClass: "status-pulse",
  },
  {
    key: "energetic",
    label: "元气满满",
    defaultText: "元气满满",
    iconClass: "icon-[mingcute--sun-fill]",
    colorClass: "text-amber-500",
    animClass: "status-spin",
  },
  {
    key: "emo",
    label: "emo",
    defaultText: "emo中",
    iconClass: "icon-[mingcute--sad-fill]",
    colorClass: "text-violet-400",
    animClass: "status-float",
  },
  {
    key: "study",
    label: "学习中",
    defaultText: "学习中",
    iconClass: "icon-[mingcute--book-2-fill]",
    colorClass: "text-sky-500",
    animClass: "status-drift",
  },
  {
    key: "busy",
    label: "忙碌",
    defaultText: "忙碌中",
    iconClass: "icon-[mingcute--fire-fill]",
    colorClass: "text-orange-500",
    animClass: "status-wiggle",
  },
  {
    key: "dnd",
    label: "勿扰",
    defaultText: "请勿打扰",
    iconClass: "icon-[mingcute--moon-fill]",
    colorClass: "text-indigo-400",
    animClass: "status-float",
  },
  {
    key: "sleep",
    label: "睡觉",
    defaultText: "睡觉中",
    iconClass: "icon-[mingcute--moon-stars-fill]",
    colorClass: "text-blue-500",
    animClass: "status-pulse",
  },
  {
    key: "away",
    label: "离开",
    defaultText: "暂时离开",
    iconClass: "icon-[mingcute--cloud-fill]",
    colorClass: "text-neutral-400",
    animClass: "status-drift",
  },
];

const BADGE_SELECTOR = "#profile-status-badge, .about-status-pill";
const MODAL_ID = "status-modal";

let bound = false;
let modalEventsBound = false;

let pendingConfig: Record<string, unknown> | null = null;

let selectedKey = "online";

function getOption(key: string): StatusOption | undefined {
  return STATUS_OPTIONS.find((o) => o.key === key);
}

function clearStatusTexts(settings: Record<string, unknown>) {
  STATUS_OPTIONS.forEach((o) => {
    settings[o.key] = "";
  });
  delete settings.statusText;
}

function getThemeName(): string {
  const el = document.getElementById("config-carrier");
  return el?.getAttribute("data-theme-name") || "Ethereal";
}

function getJsonConfigUrl(): string {
  return `/apis/api.console.halo.run/v1alpha1/themes/${getThemeName()}/json-config`;
}

function getCurrentStatus(): string {
  const badge = document.querySelectorAll(BADGE_SELECTOR).item(0);
  const fromDom = badge?.getAttribute("data-status");
  if (fromDom) return fromDom;
  const settings = (
    getThemeConfig() as {
      sidebar?: { profile?: { statusSettings?: Record<string, unknown> } };
    } | null
  )?.sidebar?.profile?.statusSettings;
  const fromConfig = settings?.status;
  return typeof fromConfig === "string" && getOption(fromConfig)
    ? fromConfig
    : "online";
}

function getStatusText(key: string): string {
  const opt = getOption(key);
  if (!opt) return "";
  const custom = getCustomText(key);
  return custom.trim() ? custom.trim() : opt.defaultText;
}

function getCustomText(key: string): string {
  const config = getThemeConfig() as {
    sidebar?: {
      profile?: {
        statusSettings?: Record<string, unknown> & {
          statusText?: Record<string, string>;
        };
      };
    };
  } | null;
  const settings = config?.sidebar?.profile?.statusSettings;
  if (!settings) return "";
  const flat = settings[key];
  if (typeof flat === "string") return flat;
  const nested = settings.statusText?.[key];
  return typeof nested === "string" ? nested : "";
}

function syncTooltip() {
  const status = getCurrentStatus();
  const opt = getOption(status) || STATUS_OPTIONS[0];
  document.querySelectorAll(BADGE_SELECTOR).forEach((badge) => {
    const isPill = badge.classList.contains("about-status-pill");
    badge.setAttribute(
      "data-tooltip",
      isPill
        ? t("profile.switchStatus", "切换当前状态")
        : getStatusText(opt.key),
    );
    badge.removeAttribute("title");
  });
}

function setBadgeStatus(status: string) {
  const opt = getOption(status) || STATUS_OPTIONS[0];
  document.querySelectorAll(BADGE_SELECTOR).forEach((badge) => {
    const isPill = badge.classList.contains("about-status-pill");
    badge.setAttribute("data-status", opt.key);
    const icon = document.createElement("span");
    icon.className =
      `${opt.iconClass} ${opt.colorClass} ${opt.animClass}` +
      (isPill ? " about-status-ico" : "");
    badge.textContent = "";
    badge.appendChild(icon);
    if (isPill) {
      const text = document.createElement("span");
      text.className = "about-status-text";
      text.textContent = getStatusText(opt.key);
      badge.appendChild(text);
    }
  });
  syncTooltip();
  // 通知外部展示位（账户面板的状态胶囊）同步新状态；配置写回后 badge 与胶囊必须一致
  document.dispatchEvent(
    new CustomEvent("ethereal:status-changed", {
      detail: { key: opt.key },
    }),
  );
}

type FetchResult =
  | { ok: true; config: Record<string, unknown> }
  | { ok: false; reason: "unauthorized" | "network" };

async function fetchJsonConfig(): Promise<FetchResult> {
  try {
    const resp = await fetch(getJsonConfigUrl(), {
      credentials: "same-origin",
    });
    if (resp.status === 401 || resp.status === 403) {
      return { ok: false, reason: "unauthorized" };
    }
    if (!resp.ok) return { ok: false, reason: "network" };
    const config = (await resp.json()) as Record<string, unknown>;
    return { ok: true, config };
  } catch {
    return { ok: false, reason: "network" };
  }
}

function getModal(): HTMLElement {
  let modal = document.getElementById(MODAL_ID) as HTMLElement | null;
  if (!modal) {
    modal = buildModal();
    document.body.appendChild(modal);
  }
  return modal;
}

function buildModal(): HTMLElement {
  const modal = document.createElement("div");
  modal.id = MODAL_ID;

  const backdrop = document.createElement("div");
  backdrop.className = "status-backdrop";
  modal.appendChild(backdrop);

  const card = document.createElement("div");
  card.className = "status-card";

  const header = document.createElement("div");
  header.className = "status-header";

  const close = document.createElement("button");
  close.type = "button";
  close.className = "status-close";
  close.setAttribute("aria-label", t("common.close", "关闭"));
  const closeIcon = document.createElement("span");
  closeIcon.className = "icon-[material-symbols--close-rounded]";
  close.appendChild(closeIcon);
  header.appendChild(close);

  const title = document.createElement("div");
  title.className = "status-title";
  title.textContent = t("profile.switchStatus", "切换当前状态");
  header.appendChild(title);

  const divider = document.createElement("div");
  divider.className = "status-title-divider";
  header.appendChild(divider);

  card.appendChild(header);

  const body = document.createElement("div");
  body.className = "status-body";
  card.appendChild(body);

  const footer = document.createElement("div");
  footer.className = "status-footer";
  card.appendChild(footer);

  modal.appendChild(card);
  return modal;
}

function showModal(bodyNode: HTMLElement, footerNode: HTMLElement | null) {
  const modal = getModal();
  // 绑定必须在展示时兜住：账户面板经 window.__etherealStatusApi 直接调 openStatusModal，
  // 绕过徽章那条 document 委托，只在点击处绑定会让模态框按钮全部无响应
  bindModalEvents(modal);
  const body = modal.querySelector<HTMLElement>(".status-body");
  const footer = modal.querySelector<HTMLElement>(".status-footer");
  if (body) {
    body.textContent = "";
    body.appendChild(bodyNode);
  }
  if (footer) {
    footer.textContent = "";
    footer.style.display = footerNode ? "" : "none";
    if (footerNode) footer.appendChild(footerNode);
  }
  modal.classList.add("is-open");
  lockPageScroll();
}

function buildOptionsNode(currentKey: string): HTMLElement {
  const container = document.createElement("div");
  container.className = "status-options";
  for (const o of STATUS_OPTIONS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className =
      "status-option card-hover-lift" +
      (o.key === currentKey ? " is-active" : "");
    btn.setAttribute("data-status", o.key);

    const icon = document.createElement("span");
    icon.className = `status-option-icon ${o.iconClass} ${o.colorClass} ${o.animClass}`;
    btn.appendChild(icon);

    const label = document.createElement("span");
    label.className = "status-option-label";
    label.textContent = getStatusText(o.key);
    btn.appendChild(label);

    const check = document.createElement("span");
    check.className =
      "status-option-check icon-[material-symbols--check-rounded]";
    btn.appendChild(check);

    container.appendChild(btn);
  }
  return container;
}

function buildTextFieldNode(): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "status-custom-text";
  const input = document.createElement("input");
  input.type = "text";
  input.id = "status-text-input";
  input.className = "status-text-input";
  input.maxLength = 10;
  input.placeholder = t(
    "profile.customTextPlaceholder",
    "自定义文案（留空用默认，限 10 字）",
  );
  input.value = getCustomText(selectedKey);
  wrap.appendChild(input);
  return wrap;
}

function buildButton(
  label: string,
  id: string,
  variant: "primary" | "ghost" = "primary",
): HTMLButtonElement {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className =
    variant === "primary" ? "status-btn-primary" : "status-btn-ghost";
  btn.id = id;
  btn.textContent = label;
  return btn;
}

let closing = false;

function hideModal() {
  const modal = getModal();
  if (!modal.classList.contains("is-open") || closing) return;
  closing = true;
  const card = modal.querySelector<HTMLElement>(".status-card");
  const backdrop = modal.querySelector<HTMLElement>(".status-backdrop");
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
    modal.classList.remove("is-open");
    if (card) {
      card.style.opacity = "";
      card.style.transform = "";
      card.style.transition = "";
    }
    if (backdrop) {
      backdrop.style.opacity = "";
      backdrop.style.transition = "";
    }
    closing = false;
    unlockPageScroll();
  }, 150);
}

function bindModalEvents(modal: HTMLElement) {
  if (modalEventsBound) return;
  modalEventsBound = true;

  modal.querySelector(".status-backdrop")?.addEventListener("click", hideModal);
  modal.querySelector(".status-close")?.addEventListener("click", hideModal);

  modal.addEventListener("click", (e) => {
    const target = e.target as Element | null;
    if (!target || !(target instanceof Element)) return;
    if (target.closest("#status-btn-close")) {
      hideModal();
      return;
    }
    const opt = target.closest<HTMLElement>(".status-option[data-status]");
    if (opt) {
      selectOption(opt.getAttribute("data-status") || "");
      return;
    }
    if (target.closest("#status-btn-confirm")) {
      void applyStatus();
    }
  });
}

function showTipModal(reason: "unauthorized" | "network", extraMsg?: string) {
  const isPermission = reason === "unauthorized" || !extraMsg;

  const tip = document.createElement("div");
  tip.className = "status-tip";
  const icon = document.createElement("span");
  icon.className =
    "status-tip-icon " +
    (isPermission
      ? "icon-[material-symbols--lock-rounded] text-(--primary)"
      : "icon-[mdi--cloud-off-outline] text-neutral-400");
  tip.appendChild(icon);
  const p = document.createElement("p");
  p.className = "status-tip-text";
  p.textContent = isPermission
    ? t("profile.noPermission", "暂无权限切换，请先登录管理员账号后再操作。")
    : extraMsg || t("profile.networkError", "网络异常，请稍后再试。");
  tip.appendChild(p);

  const footerNode = isPermission
    ? null
    : buildButton(t("profile.gotIt", "知道了"), "status-btn-close");
  showModal(tip, footerNode);
}

function selectOption(key: string) {
  if (!getOption(key)) return;
  selectedKey = key;
  const modal = getModal();
  modal.querySelectorAll<HTMLElement>(".status-option").forEach((el) => {
    el.classList.toggle("is-active", el.getAttribute("data-status") === key);
  });
  const input = modal.querySelector<HTMLInputElement>("#status-text-input");
  if (input) input.value = getCustomText(key);
}

async function cleanupStaleStatusText(
  config: Record<string, unknown>,
  currentKey: string,
) {
  const sidebar = (config.sidebar ??= {}) as Record<string, unknown>;
  const profile = (sidebar.profile ??= {}) as Record<string, unknown>;
  const settings = (profile.statusSettings ??= {}) as Record<string, unknown>;
  let dirty = false;
  for (const o of STATUS_OPTIONS) {
    if (o.key === currentKey) continue;
    if (settings[o.key] !== undefined) {
      settings[o.key] = "";
      dirty = true;
    }
  }
  if (settings.statusText !== undefined) {
    delete settings.statusText;
    dirty = true;
  }
  if (!dirty) return;
  try {
    const resp = await fetch(getJsonConfigUrl(), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
      credentials: "same-origin",
    });
    if (resp.ok || resp.status === 204) {
      setThemeConfig(config);
    }
  } catch {}
}

async function openStatusModal() {
  const result = await fetchJsonConfig();
  if (!result.ok) {
    showTipModal(result.reason);
    return;
  }
  pendingConfig = result.config;

  selectedKey = getCurrentStatus();

  await cleanupStaleStatusText(result.config, selectedKey);

  const body = document.createElement("div");
  body.appendChild(buildOptionsNode(selectedKey));
  body.appendChild(buildTextFieldNode());

  showModal(
    body,
    buildButton(t("profile.confirmSwitch", "确认切换"), "status-btn-confirm"),
  );
}

async function applyStatus() {
  const key = selectedKey;
  if (!getOption(key)) return;
  if (!pendingConfig) {
    const result = await fetchJsonConfig();
    if (!result.ok) {
      showTipModal(result.reason);
      return;
    }
    pendingConfig = result.config;
  }

  const config = pendingConfig;
  const sidebar = (config.sidebar ??= {}) as Record<string, unknown>;
  const profile = (sidebar.profile ??= {}) as Record<string, unknown>;
  const statusSettings = (profile.statusSettings ??= {}) as Record<
    string,
    unknown
  >;
  statusSettings.status = key;
  const textInput =
    getModal().querySelector<HTMLInputElement>("#status-text-input");
  const text = textInput
    ? splitGraphemes(textInput.value.trim()).slice(0, 10).join("")
    : "";
  clearStatusTexts(statusSettings);
  statusSettings[key] = text;

  try {
    const resp = await fetch(getJsonConfigUrl(), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
      credentials: "same-origin",
    });
    if (resp.ok || resp.status === 204) {
      setThemeConfig(config);
      pendingConfig = null;
      setBadgeStatus(key);
      hideModal();
      return;
    }
    if (resp.status === 401 || resp.status === 403) {
      showTipModal("unauthorized");
      return;
    }
    showTipModal("network", `保存失败（HTTP ${resp.status}），请稍后再试`);
  } catch {
    showTipModal("network");
  }
}

export function initProfileStatus(): void {
  if (bound) return;
  bound = true;

  window.__etherealStatusApi = {
    options: STATUS_OPTIONS,
    text: getStatusText,
    open: () => void openStatusModal(),
    switchLabel: t("profile.switchStatus", "切换当前状态"),
  };

  syncTooltip();

  const bindSwup = () => {
    const swup = (
      window as unknown as {
        swup?: { hooks?: { on: (...args: unknown[]) => void } };
      }
    ).swup;
    if (
      swup?.hooks &&
      !(window as unknown as { __profileStatusSwupBound?: boolean })
        .__profileStatusSwupBound
    ) {
      (
        window as unknown as { __profileStatusSwupBound: boolean }
      ).__profileStatusSwupBound = true;
      swup.hooks.on("page:view", syncTooltip);
    }
  };
  if ((window as unknown as { swup?: { hooks?: unknown } }).swup?.hooks) {
    bindSwup();
  } else {
    document.addEventListener("swup:enable", bindSwup);
  }

  document.addEventListener("click", (e) => {
    const target = e.target as Element | null;
    if (!target || !(target instanceof Element)) return;

    const badge = target.closest(BADGE_SELECTOR);
    if (!badge) return;
    e.preventDefault();
    e.stopPropagation();

    const modal = getModal();
    bindModalEvents(modal);
    if (modal.classList.contains("is-open")) {
      hideModal();
    } else {
      void openStatusModal();
    }
  });
}
