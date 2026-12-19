// @ts-nocheck
import { safeGetItem, safeRemoveItem } from "../../utils/safe-storage";

(function () {
  var container = document.getElementById("post-list-container");
  if (!container) return;

  if (!container.dataset.serverLayout) {
    container.dataset.serverLayout = container.classList.contains(
      "post-grid-mode",
    )
      ? "grid"
      : "list";
  }

  var carrier = document.getElementById("config-carrier");
  var switchable =
    (!carrier || carrier.dataset.visitorEnable !== "false") &&
    (!carrier || carrier.dataset.visitorAppearance !== "false");
  if (!switchable) {
    safeRemoveItem("postListLayout");
    return;
  }

  var mode = safeGetItem("postListLayout");
  if (mode !== "list" && mode !== "grid") return;
  if (mode === container.dataset.serverLayout) return;

  container.classList.toggle("post-grid-mode", mode === "grid");
  container.classList.toggle("post-list-mode", mode === "list");

  if (typeof window.__postListRelayout === "function") {
    window.__postListRelayout();
  }
})();

(function () {
  var container = document.getElementById("post-list-container");
  if (!container) return;
  var carrier = document.getElementById("config-carrier");
  var switchable =
    (!carrier || carrier.dataset.visitorEnable !== "false") &&
    (!carrier || carrier.dataset.visitorAppearance !== "false");
  if (!switchable) {
    safeRemoveItem("postListMasonry");
    return;
  }
  var masonry = safeGetItem("postListMasonry");
  if (masonry === "true" || masonry === "false") {
    container.setAttribute("data-masonry", masonry);
  }
})();
