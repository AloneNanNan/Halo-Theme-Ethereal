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

  // 内容区宽度达到 560px 时排两列
  var TWO_COLUMN_MIN_WIDTH = 560;

  function applyMasonry(container) {
    var items = Array.prototype.slice.call(
      container.querySelectorAll(".post-card-item"),
    );
    if (items.length === 0) return;

    var gap = 16;

    container.classList.add("masonry-active");
    container.style.position = "relative";
    container.style.display = "block";

    var containerWidth = container.offsetWidth;
    var colCount = containerWidth >= TWO_COLUMN_MIN_WIDTH ? 2 : 1;
    var itemWidth = (containerWidth - (colCount - 1) * gap) / colCount;

    // 先批量写入宽度，再统一读取高度，避免逐张卡片强制同步布局
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      item.style.transform = "";
      // 覆盖 grid 模式继承的 height:100%：瀑布流里高度必须回到内容自定
      item.style.setProperty("height", "auto", "important");
      item.style.position = "absolute";
      item.style.width = itemWidth + "px";
    }

    var heights = new Array(items.length);
    for (var j = 0; j < items.length; j++) {
      heights[j] = items[j].offsetHeight;
    }

    var colHeights = new Array(colCount).fill(0);
    for (var k = 0; k < items.length; k++) {
      var colIndex = colHeights.indexOf(Math.min.apply(null, colHeights));
      items[k].style.top = colHeights[colIndex] + "px";
      items[k].style.left = colIndex * (itemWidth + gap) + "px";
      colHeights[colIndex] += heights[k] + gap;
    }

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

  function scheduleMasonry() {
    var container = getContainer();
    if (!container || !isMasonryEnabled(container)) return;
    if (window.__postListMasonryFrame) return;
    window.__postListMasonryFrame = requestAnimationFrame(function () {
      window.__postListMasonryFrame = 0;
      var current = getContainer();
      if (!current || !isMasonryEnabled(current)) return;
      applyMasonry(current);
    });
  }

  function observeWidth(container) {
    if (typeof ResizeObserver === "undefined") return;
    if (!window.__postListMasonryObserver) {
      window.__postListMasonryObserver = new ResizeObserver(function (entries) {
        var width = entries[0].contentRect.width;
        if (width === window.__postListMasonryObservedWidth) return;
        window.__postListMasonryObservedWidth = width;
        if (typeof window.__postListScheduleMasonry === "function") {
          window.__postListScheduleMasonry();
        }
      });
    }
    window.__postListMasonryObserver.disconnect();
    window.__postListMasonryObserver.observe(container);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      init();
      bindImageLoad();
      var container = getContainer();
      if (container) observeWidth(container);
    });
  } else {
    init();
    bindImageLoad();
    var container = getContainer();
    if (container) observeWidth(container);
  }

  window.__postListRelayout = init;
  window.__postListScheduleMasonry = scheduleMasonry;

  if (!window.__postListLayoutResizeBound) {
    window.__postListLayoutResizeBound = true;
    window.addEventListener("resize", function () {
      if (typeof window.__postListScheduleMasonry === "function") {
        window.__postListScheduleMasonry();
      }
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
