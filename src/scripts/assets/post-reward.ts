// 文章打赏模态框（微信/支付宝收款二维码 + 爱发电入口）
// 构建产物：public/assets/post-reward.js（源码在 src/scripts/assets/，esbuild 编译，勿手改产物）
//
// 收款码 / 文案 / 爱发电地址由服务端经按钮 data-* 传入（空串 = 未配置）。
import { getThemeConfig } from "./_theme-config";
import { lockPageScroll, unlockPageScroll } from "../../utils/scroll-lock";
import { toast } from "../../utils/toast";

var t =
  window.__etherealI18n ||
  function (_k, f) {
    return f;
  };

(function () {
  "use strict";

  var RETRY_LIMIT = 10;

  function getRewardSettings() {
    var config = getThemeConfig();
    return (config?.post?.actionBar?.rewardSetting || {}) as {
      page_enable?: boolean;
    };
  }

  var REWARD_PAGE_URL = "/reward";

  function openRewardModal(btn: HTMLButtonElement) {
    var data = btn.dataset;
    var intro = data.rewardIntro || "";
    var wechat = data.wechatQr || "";
    var alipay = data.alipayQr || "";
    var afdian = data.afdianUrl || "";
    var rs = getRewardSettings();

    if (!wechat && !alipay && !afdian) {
      toast(t("post.noQrConfigured", "博主暂未配置收款二维码"), "info");
      return;
    }

    var style = document.getElementById("ps-keyframes");
    if (!style) {
      style = document.createElement("style");
      style.id = "ps-keyframes";
      style.textContent =
        "@keyframes ps-fade-in{from{opacity:0}to{opacity:1}}" +
        "@keyframes ps-slide-up{from{opacity:0;transform:translate(-50%,calc(-50% + 16px)) scale(0.97)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}";
      document.head.appendChild(style);
    }

    var backdrop = document.createElement("div");
    backdrop.style.cssText =
      "position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,0.4);backdrop-filter:blur(4px);animation:ps-fade-in 0.25s ease";

    var card = document.createElement("div");
    card.style.cssText =
      "position:fixed;z-index:99999;background:var(--card-bg,#fff);border-radius:var(--radius-large,20px);max-width:420px;width:calc(100% - 32px);box-shadow:0 20px 60px rgba(0,0,0,0.15);animation:ps-slide-up 0.3s ease;left:50%;top:50%;transform:translate(-50%,-50%);color:var(--deep-text,#333);overflow:hidden";

    var body = document.createElement("div");
    body.style.cssText =
      "padding:24px 28px 28px 28px;display:flex;flex-direction:column;align-items:center;gap:14px";

    var header = document.createElement("div");
    header.style.cssText =
      "display:flex;flex-direction:column;align-items:center;gap:10px;width:100%";
    var headerTitle = document.createElement("div");
    headerTitle.className = "text-90";
    headerTitle.style.cssText = "font-size:1.125rem;font-weight:700";
    headerTitle.innerHTML =
      "<span>" + t("post.rewardSupport", "打赏支持") + "</span>";
    var divider = document.createElement("div");
    divider.className = "h-1 w-5 rounded-full bg-(--primary) transition";
    header.appendChild(headerTitle);
    header.appendChild(divider);

    var desc = document.createElement("p");
    desc.style.cssText =
      "margin:0;font-size:0.875rem;line-height:1.7;color:var(--text-75,#666);text-align:center;white-space:pre-line;word-break:break-word";
    desc.textContent = intro;

    var qrCount = (wechat ? 1 : 0) + (alipay ? 1 : 0);
    var qrRow = document.createElement("div");
    qrRow.style.cssText =
      "display:flex;justify-content:center;gap:14px;width:100%";

    function buildQrItem(label: string, iconCls: string, src: string) {
      var item = document.createElement("div");
      item.className = "card-hover-lift";
      item.style.cssText =
        "flex:1 1 0;min-width:0;" +
        (qrCount === 1 ? "max-width:calc(50% - 7px);" : "") +
        "display:flex;flex-direction:column;align-items:center;gap:10px;background:#fff;border:1px solid color-mix(in oklab,var(--primary) 18%,transparent);border-radius:14px;padding:12px 12px 10px 12px;transition:transform var(--card-hover-duration,0.3s) ease,box-shadow var(--card-hover-duration,0.3s) ease";
      var img = document.createElement("img");
      img.src = src;
      img.alt = label;
      img.style.cssText =
        "width:100%;aspect-ratio:1/1;object-fit:contain;border-radius:8px;background:#fff";
      var labelEl = document.createElement("div");
      labelEl.style.cssText =
        "display:flex;align-items:center;gap:5px;font-size:0.8125rem;font-weight:600;color:var(--text-75,#555)";
      labelEl.innerHTML =
        '<span class="' +
        iconCls +
        ' text-[1rem] text-(--primary)"></span><span>' +
        label +
        "</span>";
      item.appendChild(img);
      item.appendChild(labelEl);
      return item;
    }

    if (wechat) {
      qrRow.appendChild(
        buildQrItem(
          t("post.wechat", "微信"),
          "icon-[fa6-brands--weixin]",
          wechat,
        ),
      );
    }
    if (alipay) {
      qrRow.appendChild(
        buildQrItem(
          t("post.alipay", "支付宝"),
          "icon-[fa6-brands--alipay]",
          alipay,
        ),
      );
    }

    var afdianCard: HTMLAnchorElement | null = null;
    if (afdian) {
      var afdianLink = document.createElement("a");
      afdianLink.href = afdian;
      afdianLink.target = "_blank";
      afdianLink.rel = "noopener noreferrer";
      afdianLink.className = "card-hover-lift modal-entry-card";
      afdianLink.style.cssText =
        "display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;padding:10px 14px;border:1px solid color-mix(in oklab,var(--primary) 18%,transparent);border-radius:14px;background:var(--card-bg,#fff);text-decoration:none";
      afdianLink.innerHTML =
        '<span style="flex:0 0 auto;display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9999px;background:color-mix(in oklab,var(--primary) 10%,transparent)">' +
        '<span class="icon-[fa6-solid--heart] text-[0.9rem] text-(--primary)"></span></span>' +
        '<span style="flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:0.875rem;font-weight:600;color:var(--text-75,#555)">' +
        t("page.reward.afdianAction", "前往爱发电") +
        "</span>" +
        '<span class="icon-[fa6-solid--arrow-up-right-from-square] text-[0.7rem] text-(--primary)"></span>';
      afdianCard = afdianLink;
    }

    var pageLink: HTMLAnchorElement | null = null;
    if (rs.page_enable === true) {
      var link = document.createElement("a");
      link.href = REWARD_PAGE_URL;
      link.className = "group post-modal-btn";
      link.style.cssText =
        "display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:12px 16px;border:none;border-radius:0.75rem;font-size:0.8125rem;font-weight:500;cursor:pointer;background:var(--btn-regular-bg,oklch(0.95 0.025 250));color:var(--btn-content,oklch(0.55 0.12 250));user-select:none;text-decoration:none;transition:background 0.2s,transform 0.1s";
      link.onmouseenter = function () {
        link.style.background =
          "var(--btn-regular-bg-hover,oklch(0.9 0.05 250))";
      };
      link.onmouseleave = function () {
        link.style.background = "var(--btn-regular-bg,oklch(0.95 0.025 250))";
      };
      link.innerHTML =
        '<span class="icon-[material-symbols--volunteer-activism-rounded] text-base"></span><span>' +
        t("post.rewardPage", "打赏页面") +
        "</span>";
      link.addEventListener("click", function () {
        close();
      });
      pageLink = link;
    }

    var closeBtn = document.createElement("button");
    closeBtn.className = "post-modal-close";
    closeBtn.style.cssText =
      "position:absolute;top:12px;right:12px;width:28px;height:28px;display:flex;align-items:center;justify-content:center;border:none;border-radius:0.5rem;background:transparent;color:var(--text-50,#999);cursor:pointer;transition:transform 0.12s ease,color 0.25s ease,background 0.25s ease;z-index:2";
    closeBtn.setAttribute("aria-label", t("common.close", "关闭"));
    closeBtn.innerHTML =
      '<span class="icon-[material-symbols--close-rounded] text-xl leading-none" style="transition:transform 0.25s ease"></span>';
    var closeIcon = closeBtn.querySelector("span");
    closeBtn.onmouseenter = function () {
      if (closeIcon) closeIcon.style.transform = "rotate(90deg)";
      closeBtn.style.color = "var(--primary)";
      closeBtn.style.background = "var(--btn-regular-bg,rgba(0,0,0,0.06))";
    };
    closeBtn.onmouseleave = function () {
      if (closeIcon) closeIcon.style.transform = "";
      closeBtn.style.color = "var(--text-50,#999)";
      closeBtn.style.background = "transparent";
    };

    body.appendChild(header);
    if (intro) body.appendChild(desc);
    if (wechat || alipay) body.appendChild(qrRow);
    if (afdianCard) body.appendChild(afdianCard);
    if (pageLink) body.appendChild(pageLink);
    card.appendChild(closeBtn);
    card.appendChild(body);

    document.body.appendChild(backdrop);
    document.body.appendChild(card);
    lockPageScroll();

    function close() {
      backdrop.style.transition = "opacity 0.15s ease";
      backdrop.style.opacity = "0";
      card.style.transition = "opacity 0.15s ease, transform 0.15s ease";
      card.style.opacity = "0";
      card.style.transform = "translate(-50%,calc(-50% + 8px)) scale(0.98)";
      setTimeout(function () {
        if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
        if (card.parentNode) card.parentNode.removeChild(card);
        unlockPageScroll();
      }, 150);
    }

    backdrop.addEventListener("click", close);
    closeBtn.addEventListener("click", close);
    var escHandler = function (e: KeyboardEvent) {
      if (e.key === "Escape") {
        close();
        document.removeEventListener("keydown", escHandler);
      }
    };
    document.addEventListener("keydown", escHandler);
  }

  function bindButton(): boolean {
    var btn = document.getElementById(
      "post-reward-btn",
    ) as HTMLButtonElement | null;
    if (!btn || btn.dataset.rewardBound) return false;
    var target = btn;
    target.dataset.rewardBound = "true";
    target.addEventListener("click", function () {
      openRewardModal(target);
    });
    return true;
  }

  var retryTimer: ReturnType<typeof setInterval> | null = null;
  var retryCount = 0;

  function clearRetry() {
    if (retryTimer) {
      clearInterval(retryTimer);
      retryTimer = null;
    }
  }

  function safeInit() {
    if (bindButton()) {
      clearRetry();
      return;
    }
    if (!retryTimer) {
      retryCount = 0;
      retryTimer = setInterval(function () {
        if (bindButton() || ++retryCount >= RETRY_LIMIT) {
          clearRetry();
        }
      }, 300);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", safeInit);
  } else {
    safeInit();
  }
})();
