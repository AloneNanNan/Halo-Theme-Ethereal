// @ts-nocheck
(function () {
  var MIN_BANNER_HEIGHT = 180;

  function getEl(id) {
    return document.getElementById(id);
  }

  function normalizePath(pathname) {
    return (
      pathname.replace(/\/+$/, "").replace(/\/index(?:\.html)?$/, "") || "/"
    );
  }

  function isHomepage() {
    var home = document.body && document.body.dataset.homeUrl;
    var pathname = normalizePath(window.location.pathname);
    if (home) {
      return (
        pathname ===
        normalizePath(new URL(home, window.location.origin).pathname)
      );
    }
    return pathname === "/";
  }

  function positionOverlay() {
    var overlay = getEl("banner-overlay");
    var wrapper = getEl("banner-wrapper");
    if (overlay && wrapper) {
      overlay.style.top = "";
      overlay.style.bottom = "";
    }
  }

  function updateVisibility() {
    var overlay = getEl("banner-overlay");
    if (!overlay) return;
    if (document.documentElement.classList.contains("home-switch")) {
      overlay.classList.add("banner-text-hidden");
      return;
    }
    if (!isHomepage()) {
      overlay.classList.add("banner-text-hidden");
      return;
    }

    var wrapper = getEl("banner-wrapper");
    if (!wrapper) {
      overlay.classList.remove("banner-text-hidden");
      return;
    }
    var wasHidden = overlay.classList.contains("banner-text-hidden");
    var rect = wrapper.getBoundingClientRect();
    if (rect.bottom >= MIN_BANNER_HEIGHT) {
      overlay.classList.remove("banner-text-hidden");
      if (wasHidden) {
        document.dispatchEvent(new CustomEvent("banner:visible"));
      }
    } else {
      overlay.classList.add("banner-text-hidden");
    }
  }

  function fullUpdate() {
    updateVisibility();
    positionOverlay();
  }

  (function initOverlay() {
    var overlay = getEl("banner-overlay");
    if (overlay && overlay.style.display === "none") {
      overlay.style.display = "";
      overlay.classList.add("banner-text-hidden");
    }
  })();

  fullUpdate();

  if (!window.__bannerRespBound) {
    window.__bannerRespBound = true;

    var resizeTimer;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(fullUpdate, 150);
    });

    var scrollTimer;
    window.addEventListener(
      "scroll",
      function () {
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(function () {
          updateVisibility();
        }, 100);
      },
      { passive: true },
    );
  }
})();
