// 打赏信息表单（/reward 的自建模态框，替代「打赏插件」自带的 reward-modal.js）
// 构建产物：public/assets/reward-form.js（源码在 src/scripts/assets/，esbuild 编译，勿手改产物）
//
// 交互对齐 /links 的「申请友链」模态框（links.bundle.js）；表单标记由 reward.astro 服务端渲染，
// 本脚本只做交互与提交：captcha / config / records 三个接口，均带 15s 超时。
import {
  lockPageScroll,
  resetPageScrollLock,
  unlockPageScroll,
} from "../../utils/scroll-lock";

var t =
  window.__etherealI18n ||
  function (_k: string, f: string) {
    return f;
  };

interface RewardFormState {
  captchaId: string | null;
  captchaLoaded: boolean;
  captchaCooldownUntil: number;
  submitting: boolean;
  needLogin: boolean;
  loginChecked: boolean;
}

type RewardFormWindow = Window & {
  __rewardFormState?: RewardFormState;
  __rewardFormBound?: boolean;
  __rewardWallReload?: () => void;
};

(function () {
  "use strict";

  var API_BASE = "/apis/api.reward.nanzhiy.cn/v1alpha1";
  var MAX_AMOUNT = 1000000;
  var REQUEST_TIMEOUT = 15000;
  var AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;

  var win = window as unknown as RewardFormWindow;

  // 状态挂 window 共享：SwupScriptsPlugin 换页时会克隆重执行本脚本，新闭包必须操作同一份状态
  var state =
    win.__rewardFormState ||
    (win.__rewardFormState = {
      captchaId: null,
      captchaLoaded: false,
      captchaCooldownUntil: 0,
      submitting: false,
      needLogin: false,
      loginChecked: false,
    });

  var closeTimer: ReturnType<typeof setTimeout> | null = null;

  function byId(id: string): HTMLElement | null {
    return document.getElementById(id);
  }

  function withTimeout(): { signal?: AbortSignal; done: () => void } {
    if (typeof AbortController === "undefined") {
      return { signal: undefined, done: function () {} };
    }
    var controller = new AbortController();
    var timer = setTimeout(function () {
      controller.abort();
    }, REQUEST_TIMEOUT);
    return {
      signal: controller.signal,
      done: function () {
        clearTimeout(timer);
      },
    };
  }

  function getModal(): HTMLElement | null {
    return byId("reward-form-modal");
  }

  function getForm(): HTMLFormElement | null {
    var node = byId("reward-form");
    return node instanceof HTMLFormElement ? node : null;
  }

  function input(name: string): HTMLInputElement | null {
    var form = getForm();
    if (!form) return null;
    var item = form.elements.namedItem(name);
    return item instanceof HTMLInputElement ? item : null;
  }

  function textarea(name: string): HTMLTextAreaElement | null {
    var form = getForm();
    if (!form) return null;
    var item = form.elements.namedItem(name);
    return item instanceof HTMLTextAreaElement ? item : null;
  }

  function select(name: string): HTMLSelectElement | null {
    var form = getForm();
    if (!form) return null;
    var item = form.elements.namedItem(name);
    return item instanceof HTMLSelectElement ? item : null;
  }

  function captchaImg(): HTMLImageElement | null {
    var node = byId("reward-form-captcha-img");
    return node instanceof HTMLImageElement ? node : null;
  }

  function hasCaptcha(): boolean {
    return !!captchaImg();
  }

  function mountModalToBody() {
    var modal = getModal();
    if (modal && modal.parentElement !== document.body) {
      document.body.appendChild(modal);
    }
  }

  function clearMessage() {
    var msg = byId("reward-form-message");
    if (!msg) return;
    msg.textContent = "";
    msg.className = "link-apply-message";
  }

  function showNeedLogin() {
    showMessage(t("page.reward.formNeedLogin", "请先登录后再提交打赏信息"));
  }

  function showMessage(text: string, type?: "success") {
    var msg = byId("reward-form-message");
    if (!msg) return;
    msg.textContent = text;
    msg.className =
      "link-apply-message is-visible" +
      (type === "success" ? " is-success" : " is-error");
  }

  function refreshCaptcha() {
    var now = Date.now();
    if (now < state.captchaCooldownUntil) return;
    state.captchaCooldownUntil = now + 1500;

    var guard = withTimeout();
    fetch(API_BASE + "/public/captcha", {
      headers: { Accept: "application/json" },
      signal: guard.signal,
    })
      .then(function (res) {
        guard.done();
        if (res.status === 429) {
          showMessage(
            t("page.reward.formCaptchaBusy", "验证码获取过于频繁，请稍后再试"),
          );
          throw new Error("captcha-busy");
        }
        if (!res.ok) throw new Error("captcha-unavailable");
        return res.json();
      })
      .then(function (payload) {
        state.captchaId =
          payload && payload.id
            ? String(payload.id)
            : (null as unknown as string);
        state.captchaLoaded = true;
        var img = captchaImg();
        if (img) {
          if (payload && payload.image) img.setAttribute("src", payload.image);
          else img.removeAttribute("src");
        }
        var code = input("captchaCode");
        if (code) code.value = "";
      })
      .catch(function (err: Error) {
        guard.done();
        state.captchaId = null;
        var img = captchaImg();
        if (img) img.removeAttribute("src");
        if (!err || err.message !== "captcha-busy") {
          showMessage(
            t(
              "page.reward.formCaptchaFailed",
              "验证码加载失败，请点击图片重试",
            ),
          );
        }
      });
  }

  function captureIdleLabel() {
    var submit = byId("reward-form-submit");
    var text = submit && submit.querySelector(".reward-form-submit-text");
    if (submit && text && !submit.dataset.idleLabel) {
      submit.dataset.idleLabel = text.textContent || "";
    }
  }

  function setSubmitting(submitting: boolean) {
    state.submitting = submitting;
    var submit = byId("reward-form-submit");
    var closeBtn = byId("reward-form-close");
    if (submit instanceof HTMLButtonElement) {
      submit.disabled = submitting || state.needLogin;
      var text = submit.querySelector(".reward-form-submit-text");
      if (text) {
        text.textContent = submitting
          ? t("page.reward.formSubmitting", "提交中…")
          : submit.dataset.idleLabel || "";
      }
    }
    if (closeBtn instanceof HTMLButtonElement) closeBtn.disabled = submitting;
  }

  function checkLogin() {
    var modal = getModal();
    if (!modal || modal.dataset.requireLogin !== "true" || state.loginChecked) {
      return;
    }
    state.needLogin = true;
    setSubmitting(state.submitting);

    var guard = withTimeout();
    fetch(API_BASE + "/public/config", {
      headers: { Accept: "application/json" },
      signal: guard.signal,
    })
      .then(function (res) {
        guard.done();
        if (!res.ok) throw new Error("config-unavailable");
        return res.json();
      })
      .then(function (config) {
        state.loginChecked = true;
        state.needLogin = !!config && config.loggedIn === false;
        if (state.needLogin) showNeedLogin();
        setSubmitting(state.submitting);
      })
      .catch(function () {
        guard.done();
        state.loginChecked = true;
        state.needLogin = false;
        setSubmitting(state.submitting);
      });
  }

  function openModal() {
    var modal = getModal();
    if (!modal || state.submitting) return;
    if (closeTimer) clearTimeout(closeTimer);
    modal.classList.remove("is-closing");
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    lockPageScroll();
    clearMessage();
    captureIdleLabel();
    if (hasCaptcha() && !state.captchaLoaded) refreshCaptcha();
    checkLogin();
    var amountEl = input("amount");
    if (amountEl) {
      var focusTarget = amountEl;
      setTimeout(function () {
        focusTarget.focus();
      }, 50);
    }
  }

  function closeModal() {
    var modal = getModal();
    if (!modal || state.submitting) return;
    if (modal.classList.contains("is-closing")) return;
    var card = modal;
    card.classList.add("is-closing");
    if (closeTimer) clearTimeout(closeTimer);
    closeTimer = setTimeout(function () {
      card.classList.remove("is-open", "is-closing");
      card.setAttribute("aria-hidden", "true");
      unlockPageScroll();
    }, 200);
  }

  function submitForm() {
    var form = getForm();
    if (!form || state.submitting) return;
    var formEl = form;
    if (state.needLogin) {
      showNeedLogin();
      return;
    }
    clearMessage();

    var amountEl = input("amount");
    var nicknameEl = input("nickname");
    var contactEl = input("contact");
    var transactionEl = input("transactionNo");
    var avatarEl = input("avatar");
    var captchaEl = input("captchaCode");
    var messageEl = textarea("message");
    var methodEl = select("method");

    var rawAmount = amountEl ? amountEl.value.trim() : "";
    var amount = Number(rawAmount);
    var nickname = nicknameEl ? nicknameEl.value.trim() : "";
    var transactionNo = transactionEl ? transactionEl.value.trim() : "";
    var avatar = avatarEl ? avatarEl.value.trim() : "";
    var captchaCode = captchaEl ? captchaEl.value.trim() : "";

    if (!rawAmount) {
      showMessage(t("page.reward.formAmountRequired", "请填写打赏金额"));
      if (amountEl) amountEl.focus();
      return;
    }
    if (
      !AMOUNT_PATTERN.test(rawAmount) ||
      !isFinite(amount) ||
      amount <= 0 ||
      amount > MAX_AMOUNT
    ) {
      showMessage(
        t(
          "page.reward.formAmountInvalid",
          "打赏金额不合法（需大于 0 且最多两位小数）",
        ),
      );
      if (amountEl) amountEl.focus();
      return;
    }
    if (!nickname) {
      showMessage(t("page.reward.formNicknameRequired", "请填写昵称"));
      if (nicknameEl) nicknameEl.focus();
      return;
    }
    if (transactionEl && !transactionNo) {
      showMessage(t("page.reward.formTransactionRequired", "请填写交易单号"));
      transactionEl.focus();
      return;
    }
    if (avatar && !/^https?:\/\//i.test(avatar)) {
      showMessage(
        t("page.reward.formAvatarInvalid", "头像链接需以 http(s):// 开头"),
      );
      if (avatarEl) avatarEl.focus();
      return;
    }
    if (captchaEl) {
      if (!captchaCode) {
        showMessage(t("page.reward.formCaptchaRequired", "请输入验证码"));
        captchaEl.focus();
        return;
      }
      if (!state.captchaId) {
        showMessage(
          t("page.reward.formCaptchaFailed", "验证码加载失败，请点击图片重试"),
        );
        return;
      }
    }

    var payload: Record<string, unknown> = {
      amount: Math.round(amount * 100) / 100,
      nickname: nickname,
      method: methodEl ? methodEl.value : "wechat",
    };
    if (messageEl && messageEl.value.trim()) {
      payload.message = messageEl.value.trim();
    }
    if (contactEl && contactEl.value.trim()) {
      payload.contact = contactEl.value.trim();
    }
    if (transactionEl && transactionNo) payload.transactionNo = transactionNo;
    if (avatarEl && avatar) payload.avatar = avatar;
    if (captchaEl && state.captchaId) {
      payload.captchaId = state.captchaId;
      payload.captchaCode = captchaCode;
    }

    setSubmitting(true);

    var status = 0;

    function finish(): void {
      setSubmitting(false);
      if (hasCaptcha()) {
        state.captchaLoaded = false;
        refreshCaptcha();
      }
    }

    function handlePayload(data: Record<string, unknown>): void {
      if (status >= 200 && status < 300) {
        showMessage(
          String(
            data.message ||
              t("page.reward.formSuccess", "已提交，等待站长确认后展示"),
          ),
          "success",
        );
        formEl.reset();
        if (typeof win.__rewardWallReload === "function") {
          win.__rewardWallReload();
        }
        return;
      }
      var modal = getModal();
      if (status === 400 && modal && modal.dataset.requireLogin === "true") {
        state.loginChecked = false;
      }
      var text =
        status === 429
          ? t("page.reward.formRateLimited", "提交过于频繁，请稍后再试")
          : data.message || t("page.reward.formFailed", "提交失败，请稍后再试");
      showMessage(String(text));
    }

    var guard = withTimeout();
    // 不要加 credentials: "omit"：服务端按 cookie 判定登录态（「仅登录用户可提交」会直接 400）
    fetch(API_BASE + "/records", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
      signal: guard.signal,
    })
      .then(function (res) {
        guard.done();
        status = res.status;
        res
          .json()
          .catch(function () {
            return {} as Record<string, unknown>;
          })
          .then(handlePayload)
          .then(finish, finish);
      })
      .catch(function () {
        guard.done();
        showMessage(t("page.reward.formNetworkError", "网络异常，请稍后再试"));
        finish();
      });
  }

  if (!win.__rewardFormBound) {
    win.__rewardFormBound = true;

    document.addEventListener("click", function (e) {
      var target = e.target;
      if (!(target instanceof Element)) return;

      if (target.closest("#reward-form-open")) {
        e.preventDefault();
        openModal();
        return;
      }
      if (target.closest("#reward-form-close")) {
        closeModal();
        return;
      }
      if (target.closest("#reward-form-backdrop")) {
        closeModal();
        return;
      }
      if (target.closest("#reward-form-captcha-img")) {
        e.preventDefault();
        refreshCaptcha();
      }
    });

    document.addEventListener("submit", function (e) {
      var target = e.target;
      if (target instanceof HTMLFormElement && target.id === "reward-form") {
        e.preventDefault();
        submitForm();
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      var modal = getModal();
      if (modal && modal.classList.contains("is-open")) closeModal();
    });

    document.addEventListener("astro:after-swap", function () {
      resetPageScrollLock();
      state.submitting = false;
      state.needLogin = false;
      state.loginChecked = false;
      state.captchaId = null;
      state.captchaLoaded = false;
      var modals = document.querySelectorAll("#reward-form-modal");
      for (var i = 0; i < modals.length; i++) {
        if (modals[i].parentElement === document.body) modals[i].remove();
      }
      if (byId("reward-form-open")) {
        mountModalToBody();
      } else {
        var leftover = getModal();
        if (leftover) leftover.remove();
      }
    });
  }

  mountModalToBody();
  captureIdleLabel();
})();
