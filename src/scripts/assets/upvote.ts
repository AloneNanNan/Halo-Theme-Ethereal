// @ts-nocheck
import {
  safeGetItem,
  safeRemoveItem,
  safeSetItem,
} from "../../utils/safe-storage";
import { toast } from "../../utils/toast";

(function () {
  var t =
    window.__etherealI18n ||
    function (_key, fallback) {
      return fallback;
    };

  function init() {
    document.querySelectorAll(".moment-upvote-btn").forEach(function (btn) {
      if (btn.dataset.upvoteBound) return;
      var name = btn.getAttribute("data-moment");
      var key = "ethereal-upvote-moment-" + name;
      if (safeGetItem(key) === "1") {
        btn.classList.add("is-upvoted");
      }
      btn.addEventListener("click", function () {
        if (btn.classList.contains("is-upvoted")) return;
        safeSetItem(key, "1");
        btn.classList.add("is-upvoted");
        var countEl = btn.querySelector(".moment-upvote-count");
        if (countEl)
          countEl.textContent = parseInt(countEl.textContent || "0", 10) + 1;
        fetch("/apis/api.halo.run/v1alpha1/trackers/upvote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            group: "moment.halo.run",
            plural: "moments",
            name: name,
          }),
        })
          .then(function (res) {
            if (!res.ok) throw new Error("HTTP " + res.status);
          })
          .catch(function (e) {
            console.warn("[Upvote] 点赞失败", e && e.message);
            toast(t("common.likeFailed", "点赞失败，请稍后再试"), "error");
            safeRemoveItem(key);
            btn.classList.remove("is-upvoted");
            if (countEl)
              countEl.textContent = Math.max(
                0,
                parseInt(countEl.textContent || "0", 10) - 1,
              );
            btn.classList.add("upvote-failed");
            setTimeout(function () {
              btn.classList.remove("upvote-failed");
            }, 1200);
          });
      });
      btn.dataset.upvoteBound = "true";
    });
  }

  init();
})();
