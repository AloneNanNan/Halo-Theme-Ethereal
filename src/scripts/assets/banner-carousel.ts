// @ts-nocheck
(function () {
  if (window.__etherealBannerCarouselBound) return;
  window.__etherealBannerCarouselBound = true;

  var i18n =
    window.__etherealI18n ||
    function (_key, fallback) {
      return fallback;
    };

  var containers = [];
  var c1 = document.getElementById("banner");
  var c2 = document.getElementById("banner-mobile");
  if (c1) containers.push(c1);
  if (c2) containers.push(c2);

  var cfg = null;
  var cachedCfg = window.__themeConfig;
  if (cachedCfg !== undefined) {
    cfg = cachedCfg;
  } else {
    var configEl = document.getElementById("theme-config");
    if (configEl) {
      try {
        cfg = JSON.parse(configEl.textContent || configEl.innerText);
      } catch (e) {}
      window.__themeConfig = cfg;
    }
  }
  var bannerCfg =
    cfg && cfg.style && cfg.style.bannerStyle ? cfg.style.bannerStyle : null;
  var carouselCfg = bannerCfg && bannerCfg.carousel ? bannerCfg.carousel : {};
  var effect = carouselCfg.effect === "slide" ? "slide" : "fade";
  var showDots = carouselCfg.dots !== false;
  var preloadCount = parseInt(carouselCfg.preloadCount, 10);
  if (isNaN(preloadCount) || preloadCount < 0) preloadCount = 1;

  function initBannerCarousel(carousel) {
    var slides = carousel.querySelectorAll(".banner-slide");
    if (slides.length === 0) return;

    var srcSeen = {};
    for (var i = 0; i < slides.length; i++) {
      var slideEl = slides[i];
      if (srcSeen[slideEl.src]) {
        var sep = slideEl.src.indexOf("?") >= 0 ? "&" : "?";
        slideEl.src =
          slideEl.src +
          sep +
          "_r=" +
          i +
          "_" +
          Math.random().toString(36).slice(2);
      } else {
        srcSeen[slideEl.src] = true;
      }
    }

    var count = slides.length;
    var index = 0;
    var timer = null;
    var cleanupTimer = null;
    var visible = true;
    var dotsWrap = null;

    function readCssVar(name) {
      var v = getComputedStyle(document.documentElement)
        .getPropertyValue(name)
        .trim();
      if (!v) return null;
      var num = parseFloat(v);
      if (isNaN(num)) return null;
      return /ms$/.test(v) ? num : num * 1000;
    }

    function transitionMs() {
      return readCssVar("--dur-banner-transition") || 700;
    }

    function dwellMs() {
      var d = parseInt(carouselCfg.dwellMs, 10);
      return isNaN(d) || d <= 0 ? 5000 : d;
    }

    function updateDots() {
      if (!dotsWrap) return;
      for (var i = 0; i < dotsWrap.children.length; i++) {
        var on = i === index;
        dotsWrap.children[i].classList.toggle("bg-white/80", on);
        dotsWrap.children[i].classList.toggle("bg-white/40", !on);
        dotsWrap.children[i].setAttribute(
          "aria-current",
          on ? "true" : "false",
        );
      }
    }

    function buildDots() {
      if (!showDots || count < 2) return;
      dotsWrap = document.createElement("div");
      dotsWrap.id =
        carousel.id === "banner-mobile"
          ? "banner-mobile-carousel-dots"
          : "banner-carousel-dots";
      dotsWrap.className =
        "pointer-events-auto absolute bottom-24 right-4 z-20 flex items-center gap-2";
      for (var i = 0; i < count; i++) {
        (function (idx) {
          var dot = document.createElement("button");
          dot.type = "button";
          dot.className =
            "h-2 w-2 rounded-full bg-white/40 transition-colors duration-[var(--dur-banner-transition,700ms)] hover:bg-white/70";
          dot.setAttribute(
            "aria-label",
            i18n("banner.goToSlide", "切换到第 {0} 张").replace(
              "{0}",
              String(idx + 1),
            ),
          );
          dot.addEventListener("click", function () {
            stop();
            if (idx === index) {
              start();
            } else {
              go(idx);
            }
          });
          dotsWrap.appendChild(dot);
        })(i);
      }
      carousel.appendChild(dotsWrap);
    }

    function firstImgReady() {
      var el = slides[0];
      return !el || (el.complete && el.naturalWidth > 0);
    }

    function start() {
      if (timer !== null || !visible || count < 2) return;
      if (index === 0 && !firstImgReady()) {
        slides[0].addEventListener("load", start, { once: true });
        slides[0].addEventListener("error", startAfterFirstImgError, {
          once: true,
        });
        return;
      }
      timer = setTimeout(next, dwellMs());
    }

    function startAfterFirstImgError() {
      if (timer !== null || !visible || count < 2) return;
      timer = setTimeout(next, dwellMs());
    }

    function stop() {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    }

    function go(i) {
      if (i === index || count < 2) return;
      i = ((i % count) + count) % count;
      var from = slides[index];
      var to = slides[i];
      if (!from || !to) return;
      var dur = transitionMs();
      to.classList.add("visible");
      if (effect === "slide") {
        to.style.transition = "transform " + dur + "ms ease";
        to.style.opacity = "1";
        to.style.transform = "translateX(100%)";
        from.style.transform = "translateX(-100%)";
      }
      void to.offsetWidth;
      if (effect === "slide") {
        to.style.transform = "translateX(0)";
      }
      to.classList.add("active");
      index = i;
      stop();
      if (cleanupTimer !== null) clearTimeout(cleanupTimer);
      cleanupTimer = setTimeout(function () {
        cleanupTimer = null;
        for (var j = 0; j < count; j++) {
          if (j !== index) {
            slides[j].classList.remove("active", "visible");
            slides[j].style.transform = "";
            slides[j].style.opacity = "";
            slides[j].style.transition = "";
          }
        }
        preload();
        updateDots();
        start();
      }, dur + 50);
      updateDots();
    }

    function next() {
      go(index + 1);
    }

    var preloaded = {};

    function preload() {
      if (preloadCount <= 0 || carousel.offsetParent === null) return;
      for (var k = 1; k <= preloadCount; k++) {
        var s = slides[(index + k) % count];
        if (!s || preloaded[s.src]) continue;
        preloaded[s.src] = true;
        var img = new Image();
        // 必须与轮播图使用同一组候选，否则预加载的是原图，切换时还会再下载一次缩略图。
        img.sizes = s.sizes;
        img.srcset = s.srcset;
        img.src = s.src;
      }
    }

    function resume() {
      visible = true;
      if (carousel.offsetParent !== null) start();
    }

    function pause() {
      visible = false;
      stop();
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) pause();
      else resume();
    });

    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          if (entries[0].isIntersecting) resume();
          else pause();
        },
        { rootMargin: "100px" },
      );
      observer.observe(carousel);
    }

    buildDots();
    updateDots();
    if (carousel.offsetParent !== null) {
      preload();
      start();
    }
  }

  for (var ci = 0; ci < containers.length; ci++) {
    initBannerCarousel(containers[ci]);
  }
})();
