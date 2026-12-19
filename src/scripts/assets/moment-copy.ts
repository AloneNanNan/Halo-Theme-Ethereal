// @ts-nocheck
(function () {
  function fallbackCopy(text: string): boolean {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "0";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text: string): Promise<void> {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return fallbackCopy(text)
      ? Promise.resolve()
      : Promise.reject(new Error("copy failed"));
  }

  function flashCopied(btn: HTMLElement) {
    btn.classList.add("is-copied");
    window.setTimeout(function () {
      btn.classList.remove("is-copied");
    }, 1500);
  }

  function init() {
    document
      .querySelectorAll<HTMLButtonElement>(".moment-copy-btn")
      .forEach(function (btn) {
        if (btn.dataset.copyBound) return;
        btn.dataset.copyBound = "true";
        btn.addEventListener("click", function () {
          var path = btn.getAttribute("data-copy-path") || "";
          var url = path
            ? new URL(path, window.location.href).href
            : window.location.href;
          copyText(url)
            .then(function () {
              flashCopied(btn);
            })
            .catch(function (e) {
              console.warn("[MomentCopy] 复制失败", e);
            });
        });
      });
  }

  init();
})();
