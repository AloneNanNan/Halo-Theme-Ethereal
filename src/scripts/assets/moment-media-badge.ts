import { getThumbCropDirection } from "../../utils/thumb-crop";

(function () {
  function mark(img: HTMLImageElement) {
    var figure = img.closest(".moment-media-item");
    if (!figure) return;
    var tallEl = figure.querySelector<HTMLElement>(".moment-media-badge-tall");
    var wideEl = figure.querySelector<HTMLElement>(".moment-media-badge-wide");
    if (!tallEl || !wideEl) return;

    var direction = getThumbCropDirection(img);
    tallEl.hidden = direction !== "tall";
    wideEl.hidden = direction !== "wide";
  }

  function bind(img: HTMLImageElement) {
    if (img.dataset.badgeBound) return;
    img.dataset.badgeBound = "1";
    if (img.complete && img.naturalWidth) {
      mark(img);
    } else {
      img.addEventListener("load", function () {
        mark(img);
      });
    }
  }

  function init() {
    document
      .querySelectorAll<HTMLImageElement>(
        ".moment-media-count-1 .moment-media-item img",
      )
      .forEach(bind);
  }

  init();
})();
