// @ts-nocheck —— legacy 手写脚本迁入源码目录（保持 ES5 原样，不做类型改造）
// 瞬间点赞（已投高亮 + 禁用点击 = .is-upvoted，样式见 components.css「瞬间卡片」段）
import {
  safeGetItem,
  safeRemoveItem,
  safeSetItem,
} from "../../utils/safe-storage";

(function () {
  function init() {
    document.querySelectorAll(".moment-upvote-btn").forEach(function (btn) {
      if (btn.dataset.upvoteBound) return;
      var name = btn.getAttribute("data-moment");
      var key = "ethereal-upvote-moment-" + name;
      // 存储不可用时退化为内存态，不能影响按钮绑定与网络请求
      if (safeGetItem(key) === "1") {
        btn.classList.add("is-upvoted");
      }
      btn.addEventListener("click", function () {
        // 以按钮类为准：存储禁用时也能防止重复点击
        if (btn.classList.contains("is-upvoted")) return;
        // 乐观更新：先本地标记已投、加高亮、禁用按钮、计数 +1（失败时回滚）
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
            // fetch 只在网络层失败时 reject，非 2xx 需显式检查（否则会静默失败）
            if (!res.ok) throw new Error("HTTP " + res.status);
          })
          .catch(function (e) {
            // 点赞失败：回滚乐观更新（计数 -1、撤销高亮、恢复按钮可点、清除本地标记），
            // 并以短暂抖动闪烁提示用户（upvote-failed 类，避免新增 i18n 键）。
            // 可点性由 .is-upvoted 类统一控制：移除类即恢复，无需再动内联样式。
            console.warn("[Upvote] 点赞失败", e && e.message);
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
      // 绑定完成后再打标记：中途异常时不会留下「已绑定」的假状态
      btn.dataset.upvoteBound = "true";
    });
  }

  init();

  // Swup 页面切换后重新初始化
  // 换页后重新绑定由 SwupScriptsPlugin 重执行覆盖。
})();
