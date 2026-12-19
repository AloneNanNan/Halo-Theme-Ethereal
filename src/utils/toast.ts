export type ToastType = "info" | "success" | "error";

type ToastWindow = Window & {
  __etherealToast?: (message: string, type?: ToastType) => void;
  __etherealToastTimer?: number;
};

const TOAST_ICONS: Record<ToastType, string> = {
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5h.01"/></svg>',
  success:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/></svg>',
  error:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/></svg>',
};

const TOAST_DURATION: Record<ToastType, number> = {
  info: 2200,
  success: 2200,
  error: 3200,
};

function getToastElement(): HTMLElement | null {
  if (!document.body) return null;
  // 插件页（pages/layout.astro）不渲染 Layout.astro 的常驻容器，缺失时兜底创建
  const existing = document.querySelector<HTMLElement>("[data-ethereal-toast]");
  if (existing) return existing;
  const el = document.createElement("div");
  el.className = "ethereal-toast";
  el.setAttribute("data-ethereal-toast", "");
  el.setAttribute("role", "status");
  el.setAttribute("aria-live", "polite");
  document.body.appendChild(el);
  return el;
}

export function toast(message: string, type: ToastType = "info"): void {
  if (!message) return;
  const el = getToastElement();
  if (!el) return;
  const kind: ToastType =
    type === "success" || type === "error" ? type : "info";
  el.dataset.type = kind;
  el.textContent = "";
  const icon = document.createElement("span");
  icon.className = "ethereal-toast-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.innerHTML = TOAST_ICONS[kind];
  const text = document.createElement("span");
  text.className = "ethereal-toast-text";
  text.textContent = message;
  el.append(icon, text);
  el.classList.add("is-show");
  // 经典脚本各自打包一份本模块，计时器挂 window 才能让后一条提示清掉前一条的定时
  const w = window as unknown as ToastWindow;
  if (w.__etherealToastTimer !== undefined) {
    window.clearTimeout(w.__etherealToastTimer);
  }
  w.__etherealToastTimer = window.setTimeout(function () {
    el.classList.remove("is-show");
    w.__etherealToastTimer = undefined;
  }, TOAST_DURATION[kind]);
}

if (typeof window !== "undefined") {
  const toastWindow = window as unknown as ToastWindow;
  if (!toastWindow.__etherealToast) {
    toastWindow.__etherealToast = toast;
  }
}
