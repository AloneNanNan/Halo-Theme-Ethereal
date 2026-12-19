// 构建产物：public/assets/post-like.js（源码在 src/scripts/assets/，esbuild 编译，勿手改产物）
import { getThemeConfig } from "./_theme-config";
import {
  safeGetItem,
  safeRemoveItem,
  safeSetItem,
} from "../../utils/safe-storage";
import { toast } from "../../utils/toast";

const t =
  window.__etherealI18n ?? ((_key: string, fallback: string) => fallback);

(function () {
  var btn = document.getElementById("post-like-btn");
  if (!btn) return;

  var cfg = getThemeConfig();
  var disabled = !!(
    cfg &&
    cfg.post &&
    cfg.post.actionBar &&
    cfg.post.actionBar.like === false
  );

  if (disabled) {
    var cntEl = document.getElementById("post-like-count");
    if (cntEl) cntEl.style.display = "none";
    return;
  }

  const likeBtn = btn;
  var postName = likeBtn.getAttribute("data-post");
  var svCount = parseInt(likeBtn.getAttribute("data-count") || "0", 10);
  var key = "ethereal-like-" + postName;
  var liked = safeGetItem(key) === "1";
  var countEl = document.getElementById("post-like-count");
  var count = Math.max(
    svCount,
    parseInt(safeGetItem(key + "-count") || "0", 10) || 0,
  );

  if (liked) likeBtn.classList.add("liked");
  if (countEl) {
    countEl.textContent = count > 0 ? String(count) : "";
    if (count > 0) countEl.style.display = "flex";
  }

  var cooldownUntil = 0;

  likeBtn.addEventListener("click", function () {
    if (likeBtn.classList.contains("liked")) return;
    if (Date.now() < cooldownUntil) return;
    likeBtn.classList.add("liked");
    safeSetItem(key, "1");
    count++;
    safeSetItem(key + "-count", String(count));
    if (countEl) {
      countEl.textContent = String(count);
      countEl.style.display = "flex";
    }
    fetch("/apis/api.halo.run/v1alpha1/trackers/upvote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        group: "content.halo.run",
        plural: "posts",
        name: postName,
      }),
    })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        cooldownUntil = Date.now() + 5000;
      })
      .catch(function (e) {
        console.warn("[Like] 点赞失败", e && e.message);
        toast(t("common.likeFailed", "点赞失败，请稍后再试"), "error");
        safeRemoveItem(key);
        safeRemoveItem(key + "-count");
        likeBtn.classList.remove("liked");
        count = Math.max(svCount, count - 1);
        if (countEl) {
          countEl.textContent = count > 0 ? String(count) : "";
          if (count <= 0) countEl.style.display = "none";
        }
        likeBtn.classList.add("upvote-failed");
        setTimeout(function () {
          likeBtn.classList.remove("upvote-failed");
        }, 1200);
      });
  });
})();
