// 友链页脚本合并（构建产物：public/assets/links.bundle.js，源码在 src/scripts/assets/，esbuild 编译，勿手改产物）
// 由 requirements / collapse / copy / link-apply / random-visit / search / apply-anchor 合并，各 IIFE 守卫独立保留；
// link-apply 与 random-visit 的原 th:if 门控移除，改由内部守卫（元素不存在即不绑定/不执行）

import {
  lockPageScroll,
  resetPageScrollLock,
  unlockPageScroll,
} from "../../utils/scroll-lock";

(function () {
  function render() {
    var lists = document.querySelectorAll(
      ".requirements-list, .disclaimer-list",
    );
    lists.forEach(function (list) {
      if (list.dataset.rendered) return;
      list.dataset.rendered = "true";
      var text = list.getAttribute("data-text");
      if (text) {
        var lines = text.split("\n");
        lines.forEach(function (line) {
          if (line.trim()) {
            var li = document.createElement("li");
            li.textContent = line.trim();
            list.appendChild(li);
          }
        });
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render);
  } else {
    render();
  }
})();

(function () {
  function init() {
    document.querySelectorAll(".collapse-content").forEach(function (c) {
      if (c.dataset.transitionBound) return;
      c.dataset.transitionBound = "true";
      c.style.transition = "max-height 0.35s ease";
      c.addEventListener("transitionend", function (e) {
        if (e.propertyName === "max-height") {
          if (c.classList.contains("open")) {
            c.style.overflow = "visible";
            c.style.maxHeight = "";
          }
        }
      });
    });

    var headers = document.querySelectorAll("[data-collapse-target]");
    headers.forEach(function (header) {
      if (header.dataset.collapseBound) return;
      header.dataset.collapseBound = "true";

      header.addEventListener("click", function () {
        var targetId = header.getAttribute("data-collapse-target");
        var content = document.getElementById(targetId);
        var icon = header.querySelector(".collapse-icon");
        if (!content) return;

        var isOpen = content.classList.contains("open");

        document
          .querySelectorAll(".collapse-content.open")
          .forEach(function (c) {
            if (c !== content) {
              closePanel(c);
              var otherIcon = (
                c.parentElement || c.closest(".collapse-item")
              ).querySelector(".collapse-icon");
              if (otherIcon) otherIcon.classList.remove("is-expanded");
            }
          });

        if (!isOpen) {
          openPanel(content, icon);
        } else {
          closePanel(content, icon);
        }
      });
    });

    document.querySelectorAll(".collapse-content.open").forEach(function (c) {
      c.style.maxHeight = c.scrollHeight + "px";
      c.style.overflow = "visible";
    });
    document
      .querySelectorAll(".collapse-content:not(.open)")
      .forEach(function (c) {
        c.style.maxHeight = "0px";
        c.style.overflow = "hidden";
      });
  }

  function openPanel(content, icon) {
    content.style.overflow = "hidden";
    content.classList.add("open");
    content.style.maxHeight = content.scrollHeight + "px";
    if (icon) icon.classList.add("is-expanded");
  }

  function closePanel(content, icon) {
    var currentHeight = content.scrollHeight;
    content.style.overflow = "hidden";
    if (currentHeight <= 0) {
      content.style.maxHeight = "0px";
      content.classList.remove("open");
      if (icon) icon.classList.remove("is-expanded");
      return;
    }
    content.style.maxHeight = currentHeight + "px";
    content.offsetHeight;
    content.style.maxHeight = "0px";
    content.classList.remove("open");
    if (icon) icon.classList.remove("is-expanded");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

(function () {
  function init() {
    var buttons = document.querySelectorAll(".copy-btn");
    buttons.forEach(function (btn) {
      if (btn.dataset.copyBound) return;
      btn.dataset.copyBound = "true";

      btn.addEventListener("click", function () {
        var text = btn.getAttribute("data-copy-text");
        if (!text) {
          var container = btn.closest(".flex");
          if (container) {
            var link = container.querySelector("a");
            if (link) {
              text = link.href || link.textContent;
            }
          }
        }

        if (text) {
          text = text.trim();
          var iconSpan = btn.querySelector(
            ".icon-\\[material-symbols--content-copy-outline-rounded\\]",
          );
          var originalClasses = iconSpan ? iconSpan.className : "";

          if (iconSpan)
            iconSpan.className =
              "icon-[material-symbols--check-rounded] text-sm";
          btn.disabled = true;
          btn.classList.add("text-(--primary)");

          function restore() {
            setTimeout(function () {
              if (iconSpan) iconSpan.className = originalClasses;
              btn.disabled = false;
              btn.classList.remove("text-(--primary)");
            }, 2000);
          }

          navigator.clipboard
            .writeText(text)
            .then(restore)
            .catch(function () {
              console.warn("[Copy] Clipboard write failed");
              restore();
            });
        }
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

(function () {
  var API_BASE = "/apis/api.link.halo.run/v1alpha1/link-applications";

  var ERROR_MESSAGES = {
    "400 https://halo.run/probs/invalid-link-application":
      "请检查申请内容是否填写正确",
    "400 https://halo.run/probs/invalid-link-application-captcha":
      "验证码错误或已过期，请重新输入",
    "403 https://halo.run/probs/link-application-disabled": "友链申请暂未开放",
    "409 https://halo.run/probs/duplicate-link-application":
      "该链接已经提交过申请，请勿重复提交",
    "409 https://halo.run/probs/link-application-capacity-reached":
      "待审核申请已满，请稍后再试",
    "429 https://halo.run/probs/request-not-permitted":
      "提交过于频繁，请稍后再试",
    "503 https://halo.run/probs/link-application-unavailable":
      "服务暂时不可用，请稍后再试",
  };

  var DEFAULT_ERROR = "暂时无法提交，请稍后再试";

  // 状态挂 window 共享：本脚本会被 SwupScriptsPlugin 在换页时克隆重执行，
  // 新闭包必须操作同一份状态（监听器只在首次执行绑定一次，见文末守卫），
  // 否则多个各持独立 state 的闭包会同时响应同一事件（重复提交/重复刷新验证码）。
  var state =
    window.__linkApplyState ||
    (window.__linkApplyState = {
      challengeId: null,
      submitting: false,
      captchaCooldownUntil: 0,
      captchaLoaded: false,
    });

  var closeTimer = null;

  function getModal() {
    return document.getElementById("link-apply-modal");
  }

  function mountModalToBody() {
    var modal = document.getElementById("link-apply-modal");
    if (modal && modal.parentElement !== document.body) {
      document.body.appendChild(modal);
    }
  }

  function clearMessage() {
    var msg = document.getElementById("link-apply-message");
    if (msg) {
      msg.textContent = "";
      msg.className = "link-apply-message";
    }
  }

  function showMessage(text, type) {
    var msg = document.getElementById("link-apply-message");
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

    fetch(API_BASE + "/captcha", { method: "POST", credentials: "omit" })
      .then(function (res) {
        if (res.status === 429) {
          showMessage("操作太频繁，稍后再试");
          throw new Error("captcha-rate-limited");
        }
        if (!res.ok) throw new Error("captcha unavailable");
        return res.json();
      })
      .then(function (payload) {
        state.challengeId = payload.challengeId || null;
        state.captchaLoaded = true;
        var img = document.getElementById("link-apply-captcha-img");
        if (img) {
          if (payload.image) {
            img.setAttribute("src", payload.image);
          } else {
            img.removeAttribute("src");
          }
        }
        var code = document.getElementById("link-apply-captcha-code");
        if (code) code.value = "";
      })
      .catch(function (err) {
        state.challengeId = null;
        var img = document.getElementById("link-apply-captcha-img");
        if (img) img.removeAttribute("src");
        if (!err || err.message !== "captcha-rate-limited") {
          showMessage("验证码加载失败，请稍后重试");
        }
      });
  }

  function openModal() {
    var modal = getModal();
    if (!modal || state.submitting) return;
    clearTimeout(closeTimer);
    modal.classList.remove("is-closing");
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    lockPageScroll();
    clearMessage();
    if (!state.captchaLoaded) refreshCaptcha();
    var input = modal.querySelector('input[name="displayName"]');
    if (input) {
      setTimeout(function () {
        input.focus();
      }, 50);
    }
  }

  function closeModal() {
    var modal = getModal();
    if (!modal || state.submitting) return;
    if (modal.classList.contains("is-closing")) return;
    modal.classList.add("is-closing");
    clearTimeout(closeTimer);
    closeTimer = setTimeout(function () {
      modal.classList.remove("is-open", "is-closing");
      modal.setAttribute("aria-hidden", "true");
      unlockPageScroll();
    }, 200);
  }

  function setSubmitting(submitting) {
    state.submitting = submitting;
    var submitBtn = document.getElementById("link-apply-submit");
    var closeBtn = document.getElementById("link-apply-close");
    if (submitBtn) {
      submitBtn.disabled = submitting;
      var text = submitBtn.querySelector(".link-apply-submit-text");
      if (text) text.textContent = submitting ? "提交中..." : "提交申请";
    }
    if (closeBtn) closeBtn.disabled = submitting;
  }

  function submitApplication() {
    var form = document.getElementById("link-apply-form");
    if (!form || state.submitting) return;
    clearMessage();

    var url = form.elements.url.value.trim();
    var displayName = form.elements.displayName.value.trim();
    var captchaCode = form.elements.captchaCode.value.trim();

    if (!url || !displayName) {
      showMessage("请填写必填项（网站地址、网站名称）");
      return;
    }
    if (!captchaCode) {
      showMessage("请输入验证码");
      return;
    }
    if (!state.challengeId) {
      showMessage("验证码加载失败，请点击验证码重试");
      return;
    }

    var feedUrls = (form.elements.feedUrls.value || "")
      .split(/\r?\n/)
      .map(function (line) {
        return line.trim();
      })
      .filter(Boolean);

    var payload = {
      url: url,
      displayName: displayName,
      logo: form.elements.logo.value.trim(),
      description: form.elements.description.value.trim(),
      email: form.elements.email.value.trim(),
      backlink: form.elements.backlink.value.trim(),
      feedUrls: feedUrls,
      challengeId: state.challengeId,
      captchaCode: captchaCode,
    };

    setSubmitting(true);

    fetch(API_BASE, {
      method: "POST",
      credentials: "omit",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then(function (res) {
        if (res.status === 201) {
          showMessage("申请已提交，请等待审核", "success");
          form.reset();
          return;
        }
        return res
          .json()
          .then(function (problem) {
            var key = problem.status + " " + problem.type;
            var text =
              ERROR_MESSAGES[key] ||
              (problem.detail ? String(problem.detail) : "") ||
              DEFAULT_ERROR;
            showMessage(text);
          })
          .catch(function () {
            showMessage(DEFAULT_ERROR);
          });
      })
      .catch(function () {
        showMessage(DEFAULT_ERROR);
      })
      .finally(function () {
        setSubmitting(false);
        refreshCaptcha();
      });
  }

  if (!window.__linkApplyBound) {
    window.__linkApplyBound = true;

    document.addEventListener("click", function (e) {
      var target = e.target;
      if (!(target instanceof Element)) return;

      if (target.closest("#link-apply-btn")) {
        e.preventDefault();
        openModal();
        return;
      }
      if (target.closest("#link-apply-close")) {
        closeModal();
        return;
      }
      if (target.closest("#link-apply-backdrop")) {
        closeModal();
        return;
      }
      if (target.closest("#link-apply-captcha-img")) {
        e.preventDefault();
        refreshCaptcha();
        return;
      }
    });

    document.addEventListener("submit", function (e) {
      var form = e.target;
      if (form && form.id === "link-apply-form") {
        e.preventDefault();
        submitApplication();
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeModal();
    });

    document.addEventListener("astro:after-swap", function () {
      resetPageScrollLock();
      state.submitting = false;
      state.challengeId = null;
      state.captchaLoaded = false;
      mountModalToBody();
      if (!document.getElementById("link-apply-btn")) {
        var modal = document.getElementById("link-apply-modal");
        if (modal) modal.remove();
      }
    });
  }

  mountModalToBody();
})();

(function () {
  if (window.__randomVisitBound) return;
  window.__randomVisitBound = true;

  var t =
    window.__etherealI18n ||
    function (_key, fallback) {
      return fallback;
    };
  var SPIN_DELAY = 1500;
  var spinning = false;

  function openViaAnchor(url) {
    var a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function stopSpin(btn) {
    spinning = false;
    btn.classList.remove("spinning");
    var label = btn.querySelector(".random-visit-label");
    if (label) label.textContent = t("page.links.randomVisit", "随机访问");
  }

  function startSpin(btn, callback) {
    btn.classList.add("spinning");
    var label = btn.querySelector(".random-visit-label");
    if (label) label.textContent = t("page.links.drawing", "抽取中...");
    setTimeout(callback, SPIN_DELAY);
  }

  function collectUrls(btn) {
    var allowed = (btn.getAttribute("data-random-groups") || "").trim();
    var groups = null;
    if (allowed) {
      groups = allowed
        .split(/[\n,]/)
        .map(function (g) {
          return g.trim();
        })
        .filter(Boolean);
    }

    var urls = [];
    var anchors = document.querySelectorAll("a[data-link-group]");
    for (var i = 0; i < anchors.length; i++) {
      var a = anchors[i];
      if (!a.href) continue;
      if (groups && groups.indexOf(a.getAttribute("data-link-group")) === -1) {
        continue;
      }
      if (!/^https?:\/\//i.test(a.href)) continue;
      urls.push(a.href);
    }
    return urls;
  }

  function doRandomVisit(btn) {
    var urls = collectUrls(btn);
    if (urls.length === 0) {
      alert(t("page.links.noRandomLinks", "暂无可随机访问的友链"));
      stopSpin(btn);
      return;
    }
    openViaAnchor(urls[Math.floor(Math.random() * urls.length)]);
    stopSpin(btn);
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest("#random-visit-btn");
    if (!btn || spinning) return;

    spinning = true;
    startSpin(btn, function () {
      doRandomVisit(btn);
    });
  });
})();

(function () {
  if (window.__linksSearchBound) return;
  window.__linksSearchBound = true;

  var reduceMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  function apply() {
    var input = document.getElementById("links-search");
    var grid = document.getElementById("links-grid");
    if (!input || !grid) return;

    var query = (input.value || "").trim().toLowerCase();
    var sections = grid.querySelectorAll("[data-link-section]");
    var visibleTotal = 0;
    var entering = [];

    for (var s = 0; s < sections.length; s++) {
      var section = sections[s];
      var cards = section.querySelectorAll("a[data-link-group]");
      var shown = 0;

      for (var c = 0; c < cards.length; c++) {
        var card = cards[c];
        var haystack = (
          (card.textContent || "") +
          " " +
          (card.getAttribute("data-link-group") || "")
        ).toLowerCase();
        var match = !query || haystack.indexOf(query) !== -1;
        if (match && card.style.display === "none") entering.push(card);
        card.style.display = match ? "" : "none";
        if (match) shown++;
      }

      section.style.display = shown > 0 ? "" : "none";
      visibleTotal += shown;
    }

    playEnter(entering, grid);
    syncClear(input);

    var empty = document.getElementById("links-empty");
    if (empty) empty.classList.toggle("hidden", visibleTotal > 0);
  }

  function playEnter(cards, grid) {
    if (!cards.length) return;
    if (reduceMotionQuery && reduceMotionQuery.matches) return;
    for (var i = 0; i < cards.length; i++) {
      cards[i].classList.remove("link-card-enter");
    }
    void grid.offsetWidth;
    for (var j = 0; j < cards.length; j++) {
      cards[j].style.animationDelay =
        "min(" + j * 40 + "ms, var(--dur-entry-max, 400ms))";
      cards[j].classList.add("link-card-enter");
    }
  }

  function syncClear(input) {
    var btn = document.getElementById("links-search-clear");
    if (btn) btn.classList.toggle("hidden", !input.value);
  }

  document.addEventListener("input", function (e) {
    var target = e.target;
    if (!target || target.id !== "links-search") return;
    apply();
  });

  document.addEventListener("click", function (e) {
    var target = e.target;
    if (!target || !target.closest) return;
    if (!target.closest("#links-search-clear")) return;
    var input = document.getElementById("links-search");
    if (!input) return;
    e.preventDefault();
    input.value = "";
    apply();
    input.focus();
  });
})();

(function () {
  if (window.__linkApplyAnchorBound) return;
  window.__linkApplyAnchorBound = true;

  var NAV_OFFSET = 6 * 16;

  document.addEventListener(
    "click",
    function (e) {
      var target = e.target;
      if (!(target instanceof Element)) return;
      if (!target.closest("#link-apply-anchor")) return;
      var flow = document.getElementById("link-apply-flow");
      if (!flow) return;
      e.preventDefault();
      e.stopPropagation();
      window.scrollTo({
        top: Math.max(
          0,
          flow.getBoundingClientRect().top + window.scrollY - NAV_OFFSET,
        ),
        behavior: "smooth",
      });
    },
    true,
  );
})();
