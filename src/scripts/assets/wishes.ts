// @ts-nocheck
import { toast } from "../../utils/toast";

(function () {
  var API = "/apis/anonymous.wishboard.aobp.cn/v1alpha1";
  var CARD_COLORS = {
    green: "rgb(217,242,217)",
    yellow: "rgb(249,247,217)",
    purple: "rgb(229,215,255)",
    pink: "rgb(255,224,227)",
    blue: "rgb(199,240,255)",
    orange: "rgb(255,216,168)",
  };
  var currentFilter = "all";
  var selectedColor = "green";
  var currentType = "";
  var types = [];
  var zCounter = 200;
  var initRetries = 0;

  var isMobile =
    /Android|iPhone|iPad|iPod|webOS/i.test(navigator.userAgent) ||
    window.innerWidth < 768;

  var el = {};

  function t(key, fallback) {
    var resources =
      typeof window !== "undefined" ? window.i18nResources || {} : {};
    var v = resources[key];
    return v && v.indexOf("#{") === -1 ? v : fallback;
  }

  function format(template) {
    var args = Array.prototype.slice.call(arguments, 1);
    return String(template).replace(/\{(\d+)\}/g, function (m, i) {
      return args[+i] != null ? args[+i] : m;
    });
  }

  function cacheElements() {
    el.board = document.getElementById("wishBoard");
    el.body = document.querySelector(".wish-board-body");
    el.contentInput = document.getElementById("wishContentInput");
    el.nickInput = document.getElementById("wishNickInput");
    el.charCounter = document.getElementById("wishCharCounter");
    el.submitBtn = document.getElementById("wishSubmitBtn");
    el.polishBtn = document.getElementById("wishPolishBtn");
    el.typeBtn = document.getElementById("wishTypeBtn");
    el.typeLabel = document.getElementById("wishTypeLabel");
    el.colorPicker = document.getElementById("wishColorPicker");
    el.daysBadge = document.getElementById("wishDaysBadge");
    el.daysContent = document.getElementById("wishDaysContent");
    el.filterEmpty = document.getElementById("wishFilterEmpty");
  }

  function loadTypes() {
    types = [];
    document.querySelectorAll(".wish-tab").forEach(function (btn) {
      var slug = btn.getAttribute("data-wish-filter");
      var name = btn.getAttribute("data-wish-name");
      if (slug && slug !== "all" && name) {
        types.push({ slug: slug, displayName: name });
      }
    });
    return types;
  }

  function initCards() {
    var body = el.body;
    if (!body) return;
    var cards = body.querySelectorAll(".wish-card");
    if (cards.length === 0) return;
    var bw = body.clientWidth;
    var bh = body.clientHeight;
    if (bw < 100 || bh < 100) {
      if (initRetries++ < 30) {
        setTimeout(initCards, 100);
      }
      return;
    }
    initRetries = 0;
    var cw = 230;
    var margin = 16;
    var topStart = 70;
    var bottomReserve = 190;

    cards.forEach(function (card, i) {
      if (card.dataset.wishInit) return;
      card.dataset.wishInit = "true";

      var rotation = (Math.random() * 12 - 6).toFixed(2);
      var color = card.getAttribute("data-color") || "green";
      card.style.background = CARD_COLORS[color] || CARD_COLORS.green;

      if (!isMobile) {
        var left = margin + Math.random() * Math.max(bw - cw - margin * 2, 10);
        var top =
          topStart + Math.random() * Math.max(bh - bottomReserve - cw, 80);
        card.style.left = left + "px";
        card.style.top = top + "px";
        card.style.zIndex = zCounter++;
        card.style.transform = "rotate(" + rotation + "deg)";
        initDrag(card);
        card.addEventListener("mousedown", function () {
          card.style.zIndex = ++zCounter;
        });
      } else {
        card.style.transform = "rotate(" + rotation + "deg)";
      }
    });
  }

  function initDrag(card) {
    var header = card.querySelector(".wish-card-header");
    if (!header || header.dataset.wishDragBound) return;
    header.dataset.wishDragBound = "true";
    var body = el.body;
    var startX,
      startY,
      origX,
      origY,
      dragging = false;

    header.addEventListener("mousedown", function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      dragging = true;
      card.classList.add("dragging");
      card.style.zIndex = ++zCounter;
      startX = e.clientX;
      startY = e.clientY;
      origX = card.offsetLeft;
      origY = card.offsetTop;

      function onMove(ev) {
        if (!dragging) return;
        var nx = origX + ev.clientX - startX;
        var ny = origY + ev.clientY - startY;
        var maxLeft = Math.max(body.clientWidth - card.offsetWidth, 0);
        var maxTop = Math.max(body.clientHeight - card.offsetHeight, 0);
        nx = Math.max(0, Math.min(maxLeft, nx));
        ny = Math.max(0, Math.min(maxTop, ny));
        card.style.left = nx + "px";
        card.style.top = ny + "px";
      }
      function onUp() {
        dragging = false;
        card.classList.remove("dragging");
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
      }
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    });
  }

  function filterCards() {
    var body = el.body;
    if (!body) return;
    var cards = body.querySelectorAll(".wish-card");
    var visible = 0;
    cards.forEach(function (card) {
      var type = card.getAttribute("data-wish-type");
      var show = currentFilter === "all" || type === currentFilter;
      if (!show) {
        card.style.display = "none";
        return;
      }
      card.style.display = "";
      card.style.animation = "none";
      card.style.opacity = "0";
      void card.offsetWidth;
      card.style.animation =
        "wishCardIn 0.4s ease " + visible * 40 + "ms forwards";
      visible++;
    });
    if (el.filterEmpty) {
      el.filterEmpty.style.display = visible === 0 ? "block" : "none";
    }
  }

  function initTabs() {
    var tabs = document.querySelectorAll(".wish-tab");
    if (tabs.length === 0) return;
    tabs.forEach(function (tab) {
      if (tab.dataset.wishFilterBound) return;
      tab.dataset.wishFilterBound = "true";
      tab.addEventListener("click", function () {
        document.querySelectorAll(".wish-tab").forEach(function (x) {
          x.classList.remove("active");
        });
        tab.classList.add("active");
        currentFilter = tab.getAttribute("data-wish-filter") || "all";
        filterCards();
      });
    });
  }

  function initTypeToggle() {
    var btn = el.typeBtn;
    var label = el.typeLabel;
    if (!btn || !label) return;
    if (btn.dataset.wishTypeBound) return;
    btn.dataset.wishTypeBound = "true";
    if (types.length > 0) {
      currentType = types[0].slug;
      label.textContent = types[0].displayName;
    }
    btn.addEventListener("click", function () {
      if (types.length === 0) return;
      var idx = -1;
      for (var i = 0; i < types.length; i++) {
        if (types[i].slug === currentType) {
          idx = i;
          break;
        }
      }
      var next = types[(idx + 1) % types.length];
      currentType = next.slug;
      label.textContent = next.displayName;
    });
  }

  function initColorPicker() {
    var picker = el.colorPicker;
    if (!picker) return;
    if (picker.dataset.wishColorBound) return;
    picker.dataset.wishColorBound = "true";
    picker.querySelectorAll(".wish-bar-color").forEach(function (dot) {
      dot.addEventListener("click", function () {
        picker.querySelectorAll(".wish-bar-color").forEach(function (x) {
          x.classList.remove("active");
        });
        dot.classList.add("active");
        selectedColor = dot.getAttribute("data-wish-color") || "green";
      });
    });
  }

  function updateCharCounter() {
    var input = el.contentInput;
    var counter = el.charCounter;
    if (!input || !counter) return;
    var max = parseInt(input.getAttribute("maxlength") || "200", 10);
    var len = input.value.length;
    counter.textContent = len + "/" + max;
    counter.classList.toggle("over", len > max);
  }

  function initCharCounter() {
    var input = el.contentInput;
    if (!input) return;
    if (input.dataset.wishCharBound) return;
    input.dataset.wishCharBound = "true";
    input.addEventListener("input", updateCharCounter);
    updateCharCounter();
  }

  function initSubmit() {
    var btn = el.submitBtn;
    var input = el.contentInput;
    var nick = el.nickInput;
    if (!btn || !input) return;
    if (btn.dataset.wishSubmitBound) return;
    btn.dataset.wishSubmitBound = "true";

    function doSubmit() {
      var content = input.value.trim();
      var nickname = nick ? nick.value.trim() : "";
      var max = parseInt(input.getAttribute("maxlength") || "200", 10);
      if (!content) {
        toast(t("page.wishes.toastEmpty", "写点什么吧"), "error");
        return;
      }
      if (content.length > max) {
        toast(
          format(t("page.wishes.toastTooLong", "内容超过 {0} 字限制"), max),
          "error",
        );
        return;
      }
      var originText = btn.textContent;
      btn.disabled = true;
      btn.textContent = t("page.wishes.toastSubmitting", "发布中...");
      fetch(API + "/wishes/-/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: content,
          nickname: nickname || t("page.wishes.anonymous", "匿名"),
          color: selectedColor,
          type: currentType || "treehole",
          anonymous: !nickname,
        }),
      })
        .then(async function (r) {
          var d = await r.json();
          return { ok: r.ok, data: d };
        })
        .then(function (res) {
          if (res.ok) {
            toast(
              res.data.message || t("page.wishes.toastSubmitted", "发布成功"),
              "success",
            );
            input.value = "";
            updateCharCounter();
            if (res.data.status === "approved") {
              setTimeout(function () {
                location.reload();
              }, 800);
            }
          } else {
            toast(
              res.data.error || t("page.wishes.toastSubmitFail", "提交失败"),
              "error",
            );
          }
        })
        .catch(function () {
          toast(t("page.wishes.toastNetworkError", "网络错误"), "error");
        })
        .finally(function () {
          btn.disabled = false;
          btn.textContent = originText;
        });
    }

    btn.addEventListener("click", doSubmit);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        doSubmit();
      }
    });
  }

  function initPolish() {
    var btn = el.polishBtn;
    var input = el.contentInput;
    var nick = el.nickInput;
    if (!btn || !input) return;
    if (btn.dataset.wishPolishBound) return;
    btn.dataset.wishPolishBound = "true";
    btn.addEventListener("click", function () {
      var content = input.value.trim();
      if (!content) {
        toast(t("page.wishes.toastPolishFirst", "先写点内容再润色"), "error");
        return;
      }
      var originText = btn.textContent;
      btn.disabled = true;
      btn.textContent = t("page.wishes.toastPolishing", "润色中...");
      fetch(API + "/wishes/-/polish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: content,
          nickname: nick
            ? nick.value.trim()
            : t("page.wishes.anonymous", "匿名"),
        }),
      })
        .then(async function (r) {
          var d = await r.json();
          return { ok: r.ok, data: d };
        })
        .then(function (res) {
          if (!res.ok) {
            toast(
              res.data.error || t("page.wishes.toastPolishFail", "润色失败"),
              "error",
            );
          } else if (res.data.polished) {
            input.value = res.data.polished;
            updateCharCounter();
            toast(t("page.wishes.toastPolishDone", "润色完成"), "success");
          }
        })
        .catch(function () {
          toast(t("page.wishes.toastPolishFail", "润色失败"), "error");
        })
        .finally(function () {
          btn.disabled = false;
          btn.textContent = originText;
        });
    });
  }

  function localDayNumber(date) {
    return (
      Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
    );
  }

  function initDaysCounter() {
    var badge = el.daysBadge;
    if (!badge) return;
    var dateStr = badge.getAttribute("data-date");
    var nameA = badge.getAttribute("data-name-a") || "";
    var nameB = badge.getAttribute("data-name-b") || "";
    if (!dateStr) return;
    var value = dateStr.trim();
    var start = new Date(
      /^\d{4}-\d{2}-\d{2}$/.test(value) ? value + "T00:00:00" : value,
    );
    if (isNaN(start.getTime())) return;
    var days = localDayNumber(new Date()) - localDayNumber(start);
    var content = el.daysContent;
    if (!content) return;
    function esc(s) {
      if (!s) return "";
      var d = document.createElement("div");
      d.textContent = s;
      return d.innerHTML;
    }
    var text;
    if (nameA && nameB) {
      text = format(
        t("page.wishes.daysTogetherWith", "{0} & {1} 在一起 {2} 天"),
        esc(nameA),
        esc(nameB),
        '<span class="wish-days-num">' + days + "</span>",
      );
    } else {
      text = format(
        t("page.wishes.daysTogether", "在一起 {0} 天"),
        '<span class="wish-days-num">' + days + "</span>",
      );
    }
    content.innerHTML = text;
  }

  function init() {
    cacheElements();
    loadTypes();
    initCards();
    initTabs();
    initColorPicker();
    initSubmit();
    initPolish();
    initTypeToggle();
    initCharCounter();
    initDaysCounter();
    if (el.daysBadge && !el.daysBadge.hasAttribute("data-refresh-day")) {
      el.daysBadge.dataset.refreshDay = "";
      el.daysBadge.addEventListener("ethereal:day-change", initDaysCounter);
    }
    filterCards();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
