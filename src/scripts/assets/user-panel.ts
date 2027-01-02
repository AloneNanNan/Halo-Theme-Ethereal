/**
 * 导航栏账户面板（经典脚本，随 Navbar 输出，不依赖 app.ts 主 bundle）。
 * 数据契约、缓存与换页约定见 AGENTS.md「6.10 导航栏账户面板」。
 * 消息标题 / 正文一律 textContent 渲染（服务端数据不可信，禁止 innerHTML）。
 */
import { getThemeConfig } from "../../utils/theme-config";
import { splitGraphemes } from "../../utils/text-graphemes";
import { toast } from "../../utils/toast";

const USER_INFO_URL = "/apis/uc.api.halo.run/v1alpha1/users/-";
const NOTIFICATION_BASE = "/apis/api.notification.halo.run/v1alpha1/userspaces";
const PROFILE_CACHE_KEY = "ethereal_user_profile";
const PROFILE_CACHE_TTL = 10 * 60 * 1000;
const UNREAD_CACHE_KEY = "ethereal_user_unread";
const MESSAGE_PREVIEW_SIZE = 10;
const t =
  window.__etherealI18n ?? ((_key: string, fallback: string) => fallback);

interface UserProfile {
  name: string;
  displayName?: string;
  avatar?: string;
}

interface UserInfoResponse {
  user?: {
    metadata?: { name?: string };
    spec?: { displayName?: string; avatar?: string };
  };
}

interface NotificationSpec {
  title?: string;
  rawContent?: string;
  unread?: boolean;
}

interface NotificationItem {
  metadata?: { name?: string; creationTimestamp?: string };
  spec?: NotificationSpec;
}

interface ListResult<T> {
  total?: number;
  items?: T[];
}

const panelEl = document.querySelector<HTMLElement>("[data-user-panel]");
const triggerEl = document.querySelector<HTMLElement>(
  "[data-user-panel-trigger]",
);

if (panelEl && triggerEl && !window.__userPanelBound) {
  window.__userPanelBound = true;

  const panel = panelEl;
  const trigger = triggerEl;
  const isMember = panel.dataset.mode === "member";
  const avatarImages =
    document.querySelectorAll<HTMLImageElement>("[data-user-avatar]");
  const fallbackIcons = document.querySelectorAll<HTMLElement>(
    "[data-user-fallback]",
  );
  const nameEls = document.querySelectorAll<HTMLElement>("[data-user-name]");
  const handleEls =
    document.querySelectorAll<HTMLElement>("[data-user-handle]");
  const greetEls = document.querySelectorAll<HTMLElement>("[data-user-greet]");
  const greetingSubEl = panel.querySelector<HTMLElement>(
    "[data-user-greet-sub]",
  );
  const badgeEl = trigger.querySelector<HTMLElement>("[data-trigger-badge]");
  const listEl = panel.querySelector<HTMLElement>("[data-message-list]");
  const skeletonEl = panel.querySelector<HTMLElement>(
    "[data-message-skeleton]",
  );
  const emptyEl = panel.querySelector<HTMLElement>("[data-message-empty]");
  const markAllEl = panel.querySelector<HTMLButtonElement>("[data-mark-all]");
  const countEl = panel.querySelector<HTMLElement>("[data-unread-count]");
  const tipErrorEl = panel.querySelector<HTMLElement>("[data-tip-error]");
  const tipAuthEl = panel.querySelector<HTMLElement>("[data-tip-auth]");
  const tipPermissionEl = panel.querySelector<HTMLElement>(
    "[data-tip-permission]",
  );
  const statusBlockEl = panel.querySelector<HTMLElement>("[data-status-block]");
  const statusPillHostEl = panel.querySelector<HTMLElement>(
    "[data-status-pill-host]",
  );
  const notificationsHref =
    panel
      .querySelector<HTMLElement>("[data-view-all-unread]")
      ?.getAttribute("href") || "/uc/notifications";

  let open = false;
  let loading = false;
  let profile: UserProfile | null = null;
  let profileRequest: Promise<UserProfile> | null = null;

  function setOpen(next: boolean) {
    open = next;
    panel.classList.toggle("float-panel-closed", !next);
    trigger.setAttribute("aria-expanded", String(next));
    document.body.classList.toggle("user-panel-open", next);
    if (next && isMember) {
      void refresh();
      initStatus();
      applyGreetingSub();
    }
  }

  trigger.addEventListener("click", () => setOpen(!open));

  document.addEventListener("click", (e) => {
    if (!open) return;
    const target = e.target as Element | null;
    if (!target) return;
    if (panel.contains(target) || trigger.contains(target)) return;
    setOpen(false);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !open) return;
    setOpen(false);
    trigger.focus();
  });

  const closeOnVisit = () => setOpen(false);
  const bindSwup = () => {
    if (!window.swup?.hooks || window.__userPanelSwupBound) return;
    window.__userPanelSwupBound = true;
    window.swup.hooks.on("page:load", closeOnVisit);
  };
  if (window.swup?.hooks) bindSwup();
  else document.addEventListener("swup:enable", bindSwup);

  panel
    .querySelector<HTMLFormElement>(".user-panel-logout-form")
    ?.addEventListener("submit", () => {
      try {
        sessionStorage.removeItem(PROFILE_CACHE_KEY);
        sessionStorage.removeItem(UNREAD_CACHE_KEY);
      } catch {}
    });

  function readProfileCache(): UserProfile | null {
    try {
      const raw = sessionStorage.getItem(PROFILE_CACHE_KEY);
      if (!raw) return null;
      const cached = JSON.parse(raw) as { t?: number; user?: UserProfile };
      // name 是通知接口的必需路径参数：缺了必须丢弃，不能只按 TTL 放行
      if (!cached.user || !cached.user.name || !cached.t) return null;
      if (Date.now() - cached.t > PROFILE_CACHE_TTL) return null;
      return cached.user;
    } catch {
      return null;
    }
  }

  function writeProfileCache(user: UserProfile) {
    try {
      sessionStorage.setItem(
        PROFILE_CACHE_KEY,
        JSON.stringify({ t: Date.now(), user }),
      );
    } catch {}
  }

  function readUnreadCache(): boolean | null {
    try {
      const raw = sessionStorage.getItem(UNREAD_CACHE_KEY);
      return raw === null ? null : raw === "1";
    } catch {
      return null;
    }
  }

  function writeUnreadCache(hasUnread: boolean) {
    try {
      sessionStorage.setItem(UNREAD_CACHE_KEY, hasUnread ? "1" : "0");
    } catch {}
  }

  function applyGreetingSub() {
    if (!greetingSubEl) return;
    const hour = new Date().getHours();
    // 23–05 跨午夜：必须单独判断，写成连续区间会漏掉 0–4 点
    const text =
      hour >= 23 || hour < 5
        ? greetingSubEl.dataset.greetLate
        : hour < 11
          ? greetingSubEl.dataset.greetMorning
          : hour < 14
            ? greetingSubEl.dataset.greetNoon
            : hour < 18
              ? greetingSubEl.dataset.greetAfternoon
              : greetingSubEl.dataset.greetEvening;
    if (text) greetingSubEl.textContent = text;
  }

  function initialOf(name: string): string {
    return splitGraphemes(name.trim())[0] || "?";
  }

  function applyProfile(user: UserProfile) {
    if (!user.name) return;
    profile = user;
    const displayName = user.displayName || user.name;
    nameEls.forEach((el) => (el.textContent = displayName));
    handleEls.forEach((el) => (el.textContent = "@" + user.name));
    greetEls.forEach((el) => (el.textContent = displayName));

    fallbackIcons.forEach((el) => {
      el.className = "user-panel-avatar-fallback is-initial";
      el.textContent = initialOf(displayName);
    });

    if (!user.avatar) {
      avatarImages.forEach((img) => img.classList.add("hidden"));
      return;
    }

    const src = user.avatar;
    let anyShown = false;
    avatarImages.forEach((img) => {
      if (!img.dataset.fallbackBound) {
        img.dataset.fallbackBound = "true";
        img.addEventListener("error", () => {
          img.dataset.avatarFailed = img.getAttribute("src") || "";
          img.classList.add("hidden");
          fallbackIcons.forEach((icon) => icon.classList.remove("hidden"));
        });
      }
      if (img.dataset.avatarFailed === src) return;
      img.src = src;
      img.classList.remove("hidden");
      anyShown = true;
    });
    fallbackIcons.forEach((icon) => icon.classList.toggle("hidden", anyShown));
  }

  async function fetchProfile(): Promise<UserProfile> {
    const data = (await fetchJson(USER_INFO_URL)) as UserInfoResponse;
    const name = data.user?.metadata?.name;
    if (!name) {
      const error = new Error("invalid user payload");
      (error as { kind?: string }).kind = "http";
      throw error;
    }
    const user: UserProfile = {
      name,
      displayName: data.user?.spec?.displayName,
      avatar: data.user?.spec?.avatar,
    };
    writeProfileCache(user);
    return user;
  }

  function ensureProfile(): Promise<UserProfile> {
    if (profile) return Promise.resolve(profile);
    if (!profileRequest) {
      profileRequest = fetchProfile()
        .then((user) => {
          applyProfile(user);
          return user;
        })
        .finally(() => {
          profileRequest = null;
        });
    }
    return profileRequest;
  }

  const cachedProfile = readProfileCache();
  if (cachedProfile) applyProfile(cachedProfile);

  async function refresh() {
    if (loading) return;
    loading = true;
    clearTips();

    try {
      const user = await ensureProfile();

      const [list, unread] = await Promise.all([
        fetchJson(
          notificationUrl(user.name, `?page=0&size=${MESSAGE_PREVIEW_SIZE}`),
        ) as Promise<ListResult<NotificationItem>>,
        countUnread(user.name),
      ]);

      renderMessages(list.items || []);
      setUnread(
        typeof unread === "number"
          ? unread
          : (list.items || []).filter((item) => item.spec?.unread).length,
      );
    } catch (error) {
      const kind = (error as { kind?: string }).kind;
      if (kind === "auth") showTip("auth");
      else if (kind === "permission") showTip("permission");
      else showTip("error");
      emptyEl?.classList.add("hidden");
    } finally {
      loading = false;
      skeletonEl?.classList.add("hidden");
    }
  }

  async function countUnread(username: string): Promise<number | null> {
    try {
      const data = (await fetchJson(
        notificationUrl(
          username,
          "?page=0&size=1&fieldSelector=" +
            encodeURIComponent("spec.unread=true"),
        ),
      )) as ListResult<NotificationItem>;
      return typeof data.total === "number" ? data.total : null;
    } catch {
      return null;
    }
  }

  async function fetchUnreadNames(username: string): Promise<string[]> {
    const data = (await fetchJson(
      notificationUrl(
        username,
        "?page=0&size=1000&fieldSelector=" +
          encodeURIComponent("spec.unread=true"),
      ),
    )) as ListResult<NotificationItem>;
    return (data.items || [])
      .map((item) => item.metadata?.name)
      .filter((name): name is string => Boolean(name));
  }

  function renderMessages(items: NotificationItem[]) {
    if (!listEl) return;
    listEl.textContent = "";
    if (items.length === 0) {
      emptyEl?.classList.remove("hidden");
      return;
    }
    emptyEl?.classList.add("hidden");

    listEl.scrollTop = 0;
    items.forEach((item) => {
      const link = document.createElement("a");
      link.className = "user-panel-msg";
      link.href = notificationsHref;

      const icon = document.createElement("span");
      icon.className =
        "user-panel-msg-icon icon-[material-symbols--notifications-outline]";

      const body = document.createElement("div");
      body.className = "user-panel-msg-body";

      const title = document.createElement("div");
      title.className = "user-panel-msg-title";
      title.textContent =
        item.spec?.title || plainText(item.spec?.rawContent) || "…";

      const desc = document.createElement("div");
      desc.className = "user-panel-msg-desc";
      desc.textContent = truncate(plainText(item.spec?.rawContent), 48);

      body.appendChild(title);
      if (desc.textContent) body.appendChild(desc);

      const time = document.createElement("time");
      time.className = "user-panel-msg-time";
      time.textContent = formatTime(item.metadata?.creationTimestamp);
      if (time.textContent) body.appendChild(time);

      link.appendChild(icon);
      link.appendChild(body);

      if (item.spec?.unread) {
        const dot = document.createElement("span");
        dot.className = "user-panel-msg-dot";
        dot.dataset.unreadDot = "true";
        link.appendChild(dot);
      }

      listEl.appendChild(link);
    });
  }

  function setUnread(count: number) {
    const hasUnread = count > 0;
    if (countEl) countEl.textContent = String(count);
    if (markAllEl) markAllEl.disabled = !hasUnread;
    badgeEl?.classList.toggle("hidden", !hasUnread);
    writeUnreadCache(hasUnread);
  }

  markAllEl?.addEventListener("click", async () => {
    if (!profile || !markAllEl || markAllEl.disabled) return;
    markAllEl.disabled = true;
    try {
      const names = await fetchUnreadNames(profile.name);
      if (names.length === 0) {
        setUnread(0);
        return;
      }
      const resp = await fetch(
        notificationUrl(profile.name, "/-/mark-specified-as-read"),
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ names }),
          credentials: "same-origin",
        },
      );
      if (resp.status === 401) {
        showTip("auth");
        return;
      }
      if (resp.status === 403) {
        showTip("permission");
        return;
      }
      const contentType = resp.headers.get("content-type") || "";
      if (!resp.ok || !contentType.includes("application/json")) {
        throw new Error("HTTP " + resp.status);
      }
      setUnread(0);
      panel
        .querySelectorAll<HTMLElement>("[data-unread-dot]")
        .forEach((dot) => dot.remove());
    } catch {
      toast(
        t("userPanel.markAllReadFailed", "全部已读失败，请稍后再试"),
        "error",
      );
      markAllEl.disabled = false;
    }
  });

  async function bootstrap() {
    if (!isMember) return;
    if (readUnreadCache()) badgeEl?.classList.remove("hidden");
    try {
      const user = await ensureProfile();
      const unread = await countUnread(user.name);
      if (typeof unread === "number") setUnread(unread);
    } catch {}
  }

  let statusApi: Window["__etherealStatusApi"];
  let statusPillEl: HTMLElement | null = null;
  let statusPillIconEl: HTMLElement | null = null;
  let statusPillTextEl: HTMLElement | null = null;

  function initStatus() {
    const api = window.__etherealStatusApi;
    if (!statusBlockEl) return;
    if (!api) {
      statusBlockEl.classList.add("hidden");
      return;
    }
    statusApi = api;

    if (!statusPillEl) {
      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = "user-panel-status-pill";
      pill.addEventListener("click", () => {
        setOpen(false);
        api.open?.();
      });
      statusPillEl = pill;
      statusPillIconEl = document.createElement("span");
      statusPillIconEl.className = "user-panel-status-pill-icon";
      statusPillTextEl = document.createElement("span");
      statusPillTextEl.className = "user-panel-status-pill-text";
      statusPillEl.appendChild(statusPillIconEl);
      statusPillEl.appendChild(statusPillTextEl);
      statusPillHostEl?.appendChild(statusPillEl);
    }

    const settings = statusSettings();
    const current =
      typeof settings.status === "string" ? (settings.status as string) : "";
    renderStatusPill(current);
    statusBlockEl.classList.remove("hidden");
  }

  function renderStatusPill(key: string) {
    const api = statusApi;
    if (!api || !statusPillEl || !statusPillIconEl || !statusPillTextEl) return;
    const option =
      api.options.find((item) => item.key === key) || api.options[0];
    if (!option) return;
    const text = api.text(option.key) || option.defaultText;
    statusPillEl.dataset.status = option.key;
    statusPillIconEl.className =
      `user-panel-status-pill-icon ${option.iconClass} ` +
      `${option.colorClass} ${option.animClass}`;
    statusPillTextEl.textContent = text;
    if (api.switchLabel) {
      const label = `${text} · ${api.switchLabel}`;
      statusPillEl.setAttribute("aria-label", label);
      statusPillEl.title = label;
    }
  }

  document.addEventListener("ethereal:status-changed", (event) => {
    const key = (event as CustomEvent<{ key?: string }>).detail?.key;
    if (key) renderStatusPill(key);
  });

  function notificationUrl(username: string, suffix: string): string {
    return (
      NOTIFICATION_BASE +
      "/" +
      encodeURIComponent(username) +
      "/notifications" +
      suffix
    );
  }

  function statusSettings(): Record<string, unknown> {
    const config = getThemeConfig() as {
      sidebar?: {
        profile?: { statusSettings?: Record<string, unknown> };
      };
    } | null;
    return config?.sidebar?.profile?.statusSettings || {};
  }

  function throwKind(kind: "auth" | "permission" | "http"): never {
    const error = new Error(kind);
    (error as { kind?: string }).kind = kind;
    throw error;
  }

  async function fetchJson(url: string): Promise<unknown> {
    const resp = await fetch(url, {
      credentials: "same-origin",
      headers: { Accept: "application/json" },
    });
    if (resp.status === 401) throwKind("auth");
    if (resp.status === 403) throwKind("permission");
    if (!resp.ok) throwKind("http");
    const contentType = resp.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) throwKind("auth");
    return resp.json();
  }

  function clearTips() {
    [tipErrorEl, tipAuthEl, tipPermissionEl].forEach((el) =>
      el?.classList.add("hidden"),
    );
  }

  function showTip(kind: "auth" | "permission" | "error") {
    clearTips();
    const target =
      kind === "auth"
        ? tipAuthEl
        : kind === "permission"
          ? tipPermissionEl
          : tipErrorEl;
    target?.classList.remove("hidden");
  }

  function plainText(value: unknown): string {
    return String(value || "")
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function truncate(text: string, max: number): string {
    const chars = splitGraphemes(text);
    return chars.length > max ? chars.slice(0, max).join("") + "…" : text;
  }

  function formatTime(raw?: string): string {
    if (!raw) return "";
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return "";
    const sameDay = date.toDateString() === new Date().toDateString();
    try {
      return new Intl.DateTimeFormat(
        document.documentElement.dataset.pluginLanguage ||
          document.documentElement.lang ||
          undefined,
        {
          ...(sameDay
            ? { hour: "2-digit", minute: "2-digit" }
            : { month: "numeric", day: "numeric" }),
        },
      ).format(date);
    } catch {
      return date.toLocaleDateString();
    }
  }

  void bootstrap();
}
