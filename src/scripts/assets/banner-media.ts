// @ts-nocheck
(function () {
  if (window.__etherealBannerMediaBound) return;
  window.__etherealBannerMediaBound = true;

  var i18n =
    window.__etherealI18n ||
    function (_key, fallback) {
      return fallback;
    };

  function initVideo(video, btn) {
    if (!video) return;
    var hasBtn = !!btn;

    var userPaused = false;

    function syncUserPausedFlag() {
      if (userPaused) video.dataset.etherealUserPaused = "1";
      else delete video.dataset.etherealUserPaused;
    }

    function setPausedState(paused) {
      if (!hasBtn) return;
      var icon = btn.querySelector("span");
      if (icon) {
        icon.className = paused
          ? "icon-[material-symbols--play-arrow-rounded] text-[1.25rem]"
          : "icon-[material-symbols--pause-rounded] text-[1.25rem]";
      }
      btn.setAttribute(
        "aria-label",
        paused
          ? i18n("banner.play", "继续播放")
          : i18n("banner.pause", "暂停播放"),
      );
    }

    function playVideo() {
      var p = video.play();
      if (p && p.then) {
        p.then(function () {
          setPausedState(false);
        }).catch(function () {
          setPausedState(true);
        });
      } else {
        setPausedState(false);
      }
    }

    function pauseVideo() {
      if (!video.paused) {
        video.pause();
        setPausedState(true);
      }
    }

    if (hasBtn) {
      video.__etherealSyncIcon = function (paused) {
        setPausedState(paused);
      };

      btn.addEventListener("click", function () {
        userPaused = video.paused ? false : true;
        syncUserPausedFlag();
        if (video.paused) playVideo();
        else pauseVideo();
      });
    }

    video.addEventListener("loadeddata", function () {
      if (video.paused && !userPaused) playVideo();
    });

    video.addEventListener("error", function () {
      video.style.display = "none";
    });

    function suspend() {
      if (!video.paused) {
        video.pause();
      }
    }

    function restore() {
      if (video.offsetParent === null) return;
      if (!userPaused && video.paused) playVideo();
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) suspend();
      else restore();
    });

    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          if (entries[0].isIntersecting) restore();
          else suspend();
        },
        { rootMargin: "100px" },
      );
      observer.observe(video);
    }

    if (hasBtn && video.paused) {
      setPausedState(true);
    }
  }

  initVideo(
    document.getElementById("banner-video"),
    document.getElementById("banner-play-btn"),
  );
  initVideo(
    document.getElementById("banner-video-mobile"),
    document.getElementById("banner-play-btn-mobile"),
  );
})();
