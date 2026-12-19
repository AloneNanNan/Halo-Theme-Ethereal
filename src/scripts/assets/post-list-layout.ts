// @ts-nocheck
(function () {
  function getContainer() {
    return document.getElementById("post-list-container");
  }

  function isMasonryEnabled(container) {
    return (
      container.classList.contains("post-grid-mode") &&
      container.getAttribute("data-masonry") === "true"
    );
  }

  function getColCount(containerWidth, columnWidth, gap) {
    return Math.max(
      1,
      Math.floor((containerWidth + gap) / (columnWidth + gap)),
    );
  }

  function applyMasonry(container) {
    var items = Array.prototype.slice.call(
      container.querySelectorAll(".post-card-item"),
    );
    if (items.length === 0) return;

    var gap = 16;
    var columnWidth = parseInt(
      container.getAttribute("data-column-width") || "320",
      10,
    );
    if (!columnWidth || columnWidth < 1) columnWidth = 320;

    container.classList.add("masonry-active");
    container.style.position = "relative";
    container.style.display = "block";

    var containerWidth = container.offsetWidth;
    var colCount = getColCount(containerWidth, columnWidth, gap);
    var itemWidth = (containerWidth - (colCount - 1) * gap) / colCount;
    var colHeights = new Array(colCount).fill(0);

    items.forEach(function (item) {
      item.style.transform = "";
      // 覆盖 grid 模式继承的 height:100%：瀑布流里高度必须回到内容自定
      item.style.setProperty("height", "auto", "important");
      var colIndex = colHeights.indexOf(Math.min.apply(null, colHeights));
      item.style.position = "absolute";
      item.style.width = itemWidth + "px";
      item.style.top = colHeights[colIndex] + "px";
      item.style.left = colIndex * (itemWidth + gap) + "px";
      colHeights[colIndex] += item.offsetHeight + gap;
    });

    container.style.height = Math.max.apply(null, colHeights) + "px";
  }

  function resetLayout(container) {
    container.classList.remove("masonry-active");
    container.style.position = "";
    container.style.display = "";
    container.style.height = "";
    var items = container.querySelectorAll(".post-card-item");
    for (var i = 0; i < items.length; i++) {
      items[i].style.position = "";
      items[i].style.top = "";
      items[i].style.left = "";
      items[i].style.width = "";
      items[i].style.height = "";
      items[i].style.transform = "";
    }
  }

  function init() {
    var container = getContainer();
    if (!container) return;
    if (isMasonryEnabled(container)) {
      applyMasonry(container);
    } else {
      resetLayout(container);
    }
  }

  function bindImageLoad() {
    var container = getContainer();
    if (!container || !isMasonryEnabled(container)) return;
    var imgs = container.querySelectorAll(".post-card-cover img");
    for (var i = 0; i < imgs.length; i++) {
      (function (img) {
        if (img.complete) return;
        img.addEventListener("load", function () {
          var c = getContainer();
          if (c && isMasonryEnabled(c)) applyMasonry(c);
        });
      })(imgs[i]);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      init();
      bindImageLoad();
    });
  } else {
    init();
    bindImageLoad();
  }

  window.__postListRelayout = init;

  if (!window.__postListLayoutResizeBound) {
    window.__postListLayoutResizeBound = true;
    var resizeTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        var container = getContainer();
        if (!container || !isMasonryEnabled(container)) return;
        applyMasonry(container);
      }, 200);
    });

    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) {
        var container = getContainer();
        if (!container || !isMasonryEnabled(container)) return;
        applyMasonry(container);
      }
    });
  }
})();
