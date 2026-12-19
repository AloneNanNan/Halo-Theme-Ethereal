// @ts-nocheck
import { toast } from "../../utils/toast";

(function () {
  function splitLines(raw) {
    if (!raw) return [];
    return String(raw)
      .split(/\r?\n/)
      .map(function (s) {
        return s.trim();
      })
      .filter(function (s) {
        return s.length > 0;
      });
  }

  function render(el) {
    if (el.getAttribute("data-lines-render") !== "paragraphs") return;

    var lines = splitLines(el.getAttribute("data-lines"));
    el.textContent = "";
    if (lines.length === 0) {
      el.remove();
      return;
    }

    var frag = document.createDocumentFragment();
    lines.forEach(function (line) {
      var p = document.createElement("p");
      p.textContent = line;
      frag.appendChild(p);
    });
    el.appendChild(frag);
  }

  function sortTimeline() {
    document
      .querySelectorAll("[data-activity-timeline]:not([data-sorted])")
      .forEach(function (box) {
        box.setAttribute("data-sorted", "true");

        var rows = Array.prototype.slice.call(box.children);
        if (rows.length < 2) return;
        rows.sort(function (a, b) {
          var ka = String(a.getAttribute("data-time") || "").slice(0, 19);
          var kb = String(b.getAttribute("data-time") || "").slice(0, 19);
          if (ka === kb) return 0;
          return ka < kb ? 1 : -1;
        });
        rows.forEach(function (el) {
          box.appendChild(el);
        });

        var n = parseInt(box.getAttribute("data-count") || "5", 10);
        if (!n || n < 0) n = 5;
        rows.slice(n).forEach(function (el) {
          el.remove();
        });
      });
  }

  function init() {
    var nodes = document.querySelectorAll("[data-lines]:not([data-rendered])");
    Array.prototype.slice.call(nodes).forEach(function (el) {
      el.setAttribute("data-rendered", "true");
      render(el);
    });
    sortTimeline();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

(function () {
  var API_URL = "/apis/api.flow.post.kunkunyu.com/v1alpha1/follows/-/submit";
  var t =
    window.__etherealI18n ||
    function (_key, fallback) {
      return fallback;
    };

  function init() {
    var form = document.getElementById("about-subscribe-form");
    if (!form || form.dataset.bound) return;
    form.dataset.bound = "true";

    var input = form.querySelector("input[type='email']");
    var button = form.querySelector("button[type='submit']");
    if (!input || !button) return;
    var label = button.querySelector(".about-subscribe-submit-label");
    var defaultLabel = label ? label.textContent : button.textContent;

    function setLabel(text) {
      if (label) label.textContent = text;
      else button.textContent = text;
    }

    function fail() {
      toast(t("page.about.subscribeFail", "订阅失败，请稍后再试"), "error");
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (button.disabled) return;
      var email = input.value.trim();
      if (!email) {
        toast(
          t("page.about.subscribeEmailRequired", "请输入邮箱地址"),
          "error",
        );
        input.focus();
        return;
      }
      if (input.checkValidity && !input.checkValidity()) {
        toast(
          t("page.about.subscribeEmailInvalid", "请输入正确的邮箱地址"),
          "error",
        );
        input.focus();
        return;
      }

      button.disabled = true;
      setLabel(t("page.about.subscribeSubmitting", "提交中…"));

      fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email }),
      })
        .then(function (res) {
          if (res.ok) {
            toast(
              t("page.about.subscribeSuccess", "提交成功，收到邮件请确认订阅"),
              "success",
            );
            input.value = "";
            return;
          }
          return res
            .json()
            .then(function (data) {
              var detail =
                data && typeof data.detail === "string" ? data.detail : "";
              if (detail) toast(detail, "error");
              else fail();
            })
            .catch(fail);
        })
        .catch(fail)
        .then(function () {
          button.disabled = false;
          setLabel(defaultLabel);
        });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
