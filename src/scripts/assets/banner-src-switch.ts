// @ts-nocheck
(function () {
  var cfg = null;
  var cachedCfg = window.__themeConfig;
  if (cachedCfg !== undefined) {
    cfg = cachedCfg;
  } else {
    var configEl = document.getElementById("theme-config");
    if (!configEl) return;
    try {
      cfg = JSON.parse(configEl.textContent || configEl.innerText);
    } catch (e) {
      return;
    }
    window.__themeConfig = cfg;
  }
  var bannerCfg =
    cfg && cfg.style && cfg.style.bannerStyle ? cfg.style.bannerStyle : null;
  if (!bannerCfg || bannerCfg.useMobileSrc !== true) return;
  var hasMobileSrc = !!document.getElementById("banner-mobile");
  if (!hasMobileSrc) return;

  var desktop = document.getElementById("banner");
  var mobile = document.getElementById("banner-mobile");
  if (!desktop || !mobile) return;

  var MOBILE_QUERY = "(max-width: 767.98px)";
  var mq = window.matchMedia(MOBILE_QUERY);

  function isMobile() {
    return mq.matches;
  }

  function activeContainer() {
    return isMobile() ? mobile : desktop;
  }

  function upgradeFirstImg(container) {
    if (!container) return;
    var img = container.querySelector("img");
    if (!img || img.getAttribute("loading") === "eager") return;
    img.setAttribute("loading", "eager");
    img.setAttribute("fetchpriority", "high");
  }

  function setVideoActive(video, active) {
    if (!video) return;
    if (active) {
      if (video.dataset.etherealUserPaused) return;
      if (video.preload !== "auto") {
        video.preload = "auto";
      }
      if (video.readyState === 0) {
        video.load();
      }
      var p = video.play();
      if (p && p.catch) {
        p.catch(function () {});
      }
      if (typeof video.__etherealSyncIcon === "function") {
        video.__etherealSyncIcon(false);
      }
    } else {
      video.pause();
      video.preload = "none";
      if (typeof video.__etherealSyncIcon === "function") {
        video.__etherealSyncIcon(true);
      }
    }
  }

  function apply() {
    // 横幅关闭时容器不可见，提升加载优先级会白白下载；重新打开后由懒加载与 banner-media 接管。
    if (document.documentElement.dataset.bannerDisplay === "disabled") return;
    var active = activeContainer();
    upgradeFirstImg(active);
    if (active === desktop) {
      setVideoActive(document.getElementById("banner-video"), true);
      setVideoActive(document.getElementById("banner-video-mobile"), false);
    } else {
      setVideoActive(document.getElementById("banner-video"), false);
      setVideoActive(document.getElementById("banner-video-mobile"), true);
    }
  }

  apply();

  if (!window.__etherealBannerSrcSwitchBound) {
    window.__etherealBannerSrcSwitchBound = true;
    mq.addEventListener("change", apply);
  }
})();
