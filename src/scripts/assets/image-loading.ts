// 全站图片主色微光占位（样式见 src/styles/image-loading.css）：加载完成后加
// img-loaded 移除占位。捕获阶段监听覆盖后插入图片，Swup 换页后重新扫描。
(function () {
  const root = document.documentElement;
  const markLoaded = (img: HTMLImageElement) => {
    if (!img.classList.contains("img-loaded")) img.classList.add("img-loaded");
  };

  const scan = () => {
    document.querySelectorAll<HTMLImageElement>("img").forEach((img) => {
      // 无 src 的占位图（如账户面板头像）在资料返回、写入 src 后才会真正开始加载
      if (
        img.complete &&
        (img.currentSrc ||
          img.getAttribute("src") ||
          img.getAttribute("srcset"))
      ) {
        markLoaded(img);
      }
    });
  };

  if (!root.dataset.imageLoadingBound) {
    root.dataset.imageLoadingBound = "1";
    document.addEventListener(
      "load",
      (event) => {
        const target = event.target;
        if (target instanceof HTMLImageElement) markLoaded(target);
      },
      true,
    );
    document.addEventListener(
      "error",
      (event) => {
        const target = event.target;
        if (target instanceof HTMLImageElement) markLoaded(target);
      },
      true,
    );
  }

  scan();

  const bindSwup = () => {
    if (!window.swup?.hooks || root.dataset.imageLoadingSwupBound) return;
    root.dataset.imageLoadingSwupBound = "1";
    window.swup.hooks.on("content:replace", scan);
  };
  if (window.swup?.hooks) bindSwup();
  else document.addEventListener("swup:enable", bindSwup);
})();
