// @ts-nocheck
(function () {
  var waveValue = null;
  var waveCfg = window.__themeConfig;
  if (waveCfg === undefined) {
    var waveConfigEl = document.getElementById("theme-config");
    if (waveConfigEl) {
      try {
        waveCfg = JSON.parse(
          waveConfigEl.textContent || waveConfigEl.innerText,
        );
      } catch (e) {
        waveCfg = null;
      }
      window.__themeConfig = waveCfg;
    }
  }
  if (waveCfg) {
    var waveSw = waveCfg.style && waveCfg.style.styleSwitches;
    if (waveSw) waveValue = waveSw.banner_wave;
  }
  if (waveValue === false || waveValue === "disabled") return;
  if (
    waveValue === "desktop_only" &&
    window.matchMedia("(pointer: coarse)").matches
  ) {
    var waveBox = document.getElementById("wave-container");
    if (waveBox) waveBox.style.display = "none";
    return;
  }

  if (!document.getElementById("wave-svg-1")) return;

  if (window.__waveInited) return;
  window.__waveInited = true;

  var speeds = [18, 12, 8];
  var running = true;

  function setWaveViewBox() {
    var t = performance.now() / 1000;
    for (var i = 1; i <= 3; i++) {
      var svg = document.getElementById("wave-svg-" + i);
      if (!svg) continue;
      svg.setAttribute(
        "viewBox",
        ((t / speeds[i - 1]) % 1) * 2880 + " 0 1440 200",
      );
    }
  }

  function step() {
    setWaveViewBox();
    if (running) requestAnimationFrame(step);
  }

  function resume() {
    if (running) return;
    running = true;
    requestAnimationFrame(step);
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      running = false;
    } else {
      resume();
    }
  });

  if ("IntersectionObserver" in window) {
    var waveContainer = document.getElementById("wave-svg-1").closest("div");
    if (waveContainer) {
      var observer = new IntersectionObserver(
        function (entries) {
          if (entries[0].isIntersecting) {
            resume();
          } else {
            running = false;
          }
        },
        { rootMargin: "100px" },
      );
      observer.observe(waveContainer);
    }
  }

  requestAnimationFrame(step);
})();
