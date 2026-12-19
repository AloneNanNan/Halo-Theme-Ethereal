// @ts-nocheck
(function () {
  if (window.__etherealFilterSeg) {
    window.__etherealFilterSeg.init();
    return;
  }

  function moveTo(seg, item, animate) {
    var thumb = seg.querySelector(".seg-thumb");
    if (!thumb || !item) return;
    if (animate === false) thumb.style.transition = "none";
    thumb.style.width = item.offsetWidth + "px";
    thumb.style.transform = "translateX(" + item.offsetLeft + "px)";
    if (animate === false) {
      void thumb.offsetWidth;
      thumb.style.transition = "";
    }
  }

  function placeCurrent(seg, animate) {
    var item =
      seg.querySelector(".seg-item.seg-active") ||
      seg.querySelector(".seg-item");
    moveTo(seg, item, animate);
  }

  function initSeg(seg) {
    if (!seg.getAttribute("data-seg-ready")) {
      seg.setAttribute("data-seg-ready", "1");
      seg.addEventListener("click", function (e) {
        if (
          e.defaultPrevented ||
          e.button !== 0 ||
          e.metaKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey
        )
          return;
        var target = e.target;
        var item =
          target && target.closest ? target.closest(".seg-item") : null;
        if (item && seg.contains(item)) moveTo(seg, item, true);
      });
    }
    placeCurrent(seg, false);
  }

  function updateMask(el) {
    var max = el.scrollWidth - el.clientWidth;
    el.classList.toggle("can-scroll-left", el.scrollLeft > 2);
    el.classList.toggle("can-scroll-right", max > 2 && el.scrollLeft < max - 2);
  }

  function initScroller(sc) {
    if (sc.getAttribute("data-seg-scroll-ready")) {
      updateMask(sc);
      return;
    }
    sc.setAttribute("data-seg-scroll-ready", "1");
    sc.addEventListener(
      "scroll",
      function () {
        updateMask(sc);
      },
      { passive: true },
    );
    updateMask(sc);
  }

  function init() {
    var segs = document.querySelectorAll("[data-filter-seg]");
    Array.prototype.forEach.call(segs, function (seg) {
      initSeg(seg);
      var sc = seg.closest ? seg.closest(".seg-scroll") : null;
      if (sc) initScroller(sc);
    });
    Array.prototype.forEach.call(
      document.querySelectorAll(".seg-scroll"),
      updateMask,
    );
  }

  function refresh() {
    Array.prototype.forEach.call(
      document.querySelectorAll("[data-filter-seg]"),
      function (seg) {
        placeCurrent(seg, false);
      },
    );
  }

  window.__etherealFilterSeg = { init: init, refresh: refresh };

  window.addEventListener("resize", refresh);
  if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
    document.fonts.ready.then(refresh);
  }
  window.addEventListener("load", refresh);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
