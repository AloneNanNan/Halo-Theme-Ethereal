// 樱花特效主脚本：优先 OffscreenCanvas + Web Worker（绘制脱离主线程），不支持时回退主线程
// Canvas 2D。开关链路：后台「样式开关 → 全局樱花特效」为全站默认（data-sakura-default）；
// 访客在显示设置面板切换（localStorage 键 sakuraEnabled），setSakuraEnabled / resetSakura
// 派发 sakuraToggle 实时启停；「访客样式切换 → 特效切换」关闭时忽略 localStorage、跟随默认。
// 图片 / Worker 路径从脚本自身 src 推导（构建后自动带 /themes/Ethereal 前缀，勿硬编码），
// 并透传脚本 URL 的 ?v= 查询串做缓存失效。Swup 换页重跑本脚本，window 守卫只初始化一次；
// canvas 挂 body（Swup 容器外），动画跨页持续。

import { SAKURA_CONFIG } from "./_sakura-config";
import {
  createSakuraList,
  type Sakura,
  type SakuraContext,
  type SakuraViewport,
} from "./_sakura-core";
import { safeGetItem } from "../../utils/safe-storage";

interface SakuraManagerLike {
  init: () => void;
  stop: () => void;
  getIsRunning: () => boolean;
}

const currentScript =
  (document.currentScript as HTMLScriptElement | null) ??
  document.querySelector<HTMLScriptElement>('script[src*="/assets/sakura.js"]');
const scriptUrl = currentScript?.src ?? "";
const queryIndex = scriptUrl.indexOf("?");
const scriptQuery = queryIndex >= 0 ? scriptUrl.slice(queryIndex) : "";
const baseDir = scriptUrl ? scriptUrl.replace(/[^/]*$/, "") : "";
const IMG_URL = `${baseDir}images/effects/sakura.png${scriptQuery}`;
const WORKER_URL = `${baseDir}sakura-worker.js${scriptQuery}`;

const RESIZE_HEIGHT_THRESHOLD = 120;

function isSignificantResize(
  prevWidth: number,
  prevHeight: number,
  width: number,
  height: number,
): boolean {
  return (
    width !== prevWidth ||
    Math.abs(height - prevHeight) > RESIZE_HEIGHT_THRESHOLD
  );
}

function getCarrierData(): DOMStringMap {
  return document.getElementById("config-carrier")?.dataset ?? {};
}

function getDefaultEnabled(): boolean {
  return getCarrierData().sakuraDefault === "true";
}

function isVisitorSwitchable(): boolean {
  const d = getCarrierData();
  return d.visitorEnable !== "false" && d.visitorEffects !== "false";
}

function getEnabledOnLoad(): boolean {
  const def = getDefaultEnabled();
  if (!isVisitorSwitchable()) return def;
  const stored = safeGetItem("sakuraEnabled");
  return stored == null ? def : stored === "true";
}

function createSakuraCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.id = "canvas_sakura";
  canvas.setAttribute(
    "style",
    `position: fixed; left: 0; top: 0; pointer-events: none; z-index: ${SAKURA_CONFIG.zIndex}; transform: translateZ(0);`,
  );
  document.body.appendChild(canvas);
  return canvas;
}

class MainThreadSakuraManager implements SakuraManagerLike {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: SakuraContext | null = null;
  private list: Sakura[] = [];
  private img: HTMLImageElement | null = null;
  private rafId: number | null = null;
  private resizeRafId: number | null = null;
  private running = false;
  private generation = 0;
  private readonly viewport: SakuraViewport = {
    width: window.innerWidth,
    height: window.innerHeight,
  };

  private readonly onResize = (): void => {
    if (this.resizeRafId !== null) return;
    this.resizeRafId = requestAnimationFrame(() => {
      this.resizeRafId = null;
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (
        !isSignificantResize(
          this.viewport.width,
          this.viewport.height,
          width,
          height,
        )
      ) {
        return;
      }
      this.viewport.width = width;
      this.viewport.height = height;
      if (this.canvas) {
        this.canvas.width = width;
        this.canvas.height = height;
      }
    });
  };

  init(): void {
    if (this.running) return;
    this.running = true;
    const gen = ++this.generation;

    const image = new Image();
    image.onload = () => {
      if (gen !== this.generation) return;
      this.img = image;
      this.createCanvas();
      this.createList();
      this.startAnimation();
    };
    image.onerror = () => {
      console.warn("[Sakura] 樱花图片加载失败，特效未启动");
      if (gen === this.generation) this.stop();
    };
    image.src = IMG_URL;
  }

  private createCanvas(): void {
    const canvas = createSakuraCanvas();
    canvas.width = this.viewport.width;
    canvas.height = this.viewport.height;
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    window.addEventListener("resize", this.onResize);
  }

  private createList(): void {
    const image = this.img;
    const c = this.ctx;
    if (!image || !c) return;
    this.list = createSakuraList(SAKURA_CONFIG, image, this.viewport, c);
  }

  private startAnimation(): void {
    const c = this.ctx;
    const canvas = this.canvas;
    if (!c || !canvas) return;
    const loop = (): void => {
      c.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < this.list.length; i++) {
        this.list[i].update();
        this.list[i].draw(c);
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop(): void {
    this.generation++;
    if (this.resizeRafId !== null) {
      cancelAnimationFrame(this.resizeRafId);
      this.resizeRafId = null;
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.canvas) {
      this.canvas.remove();
      this.canvas = null;
    }
    window.removeEventListener("resize", this.onResize);
    this.img = null;
    this.ctx = null;
    this.list = [];
    this.running = false;
  }

  getIsRunning(): boolean {
    return this.running;
  }
}

class WorkerSakuraManager implements SakuraManagerLike {
  private canvas: HTMLCanvasElement | null = null;
  private worker: Worker | null = null;
  private resizeRafId: number | null = null;
  private running = false;
  private lastWidth = window.innerWidth;
  private lastHeight = window.innerHeight;

  private readonly onResize = (): void => {
    if (this.resizeRafId !== null) return;
    this.resizeRafId = requestAnimationFrame(() => {
      this.resizeRafId = null;
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (!isSignificantResize(this.lastWidth, this.lastHeight, width, height))
        return;
      this.lastWidth = width;
      this.lastHeight = height;
      this.worker?.postMessage({
        type: "resize",
        width,
        height,
      });
    });
  };

  private readonly onVisibilityChange = (): void => {
    this.worker?.postMessage({
      type: "visibilitychange",
      hidden: document.hidden,
    });
  };

  init(): void {
    if (this.running) return;
    this.running = true;

    try {
      const canvas = createSakuraCanvas();
      this.canvas = canvas;

      const offscreen = canvas.transferControlToOffscreen();
      const worker = new Worker(WORKER_URL);
      this.worker = worker;

      worker.onerror = () => {
        console.warn("[Sakura] Worker 出错，樱花特效已停止");
        this.stop();
      };
      worker.onmessage = (
        e: MessageEvent<{ type?: string; message?: string }>,
      ) => {
        const data = e.data ?? {};
        if (data.type === "error") {
          console.warn("[Sakura]", data.message ?? "worker error");
          this.stop();
        }
      };

      const width = window.innerWidth;
      const height = window.innerHeight;
      this.lastWidth = width;
      this.lastHeight = height;
      worker.postMessage(
        {
          type: "init",
          config: SAKURA_CONFIG,
          canvas: offscreen,
          width,
          height,
          imgUrl: IMG_URL,
        },
        [offscreen],
      );

      window.addEventListener("resize", this.onResize);
      document.addEventListener("visibilitychange", this.onVisibilityChange);
    } catch (err) {
      console.warn("[Sakura] Worker 初始化异常：", err);
      this.stop();
    }
  }

  stop(): void {
    if (this.resizeRafId !== null) {
      cancelAnimationFrame(this.resizeRafId);
      this.resizeRafId = null;
    }
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    window.removeEventListener("resize", this.onResize);
    document.removeEventListener("visibilitychange", this.onVisibilityChange);
    if (this.canvas) {
      this.canvas.remove();
      this.canvas = null;
    }
    this.running = false;
  }

  getIsRunning(): boolean {
    return this.running;
  }
}

function supportsWorkerSakura(): boolean {
  return (
    typeof Worker !== "undefined" &&
    "transferControlToOffscreen" in HTMLCanvasElement.prototype
  );
}

(function setupSakura(): void {
  if (window.__sakuraInitialized) return;
  window.__sakuraInitialized = true;

  const manager: SakuraManagerLike = supportsWorkerSakura()
    ? new WorkerSakuraManager()
    : new MainThreadSakuraManager();

  window.__etherealSakura = {
    init: () => {
      if (!manager.getIsRunning()) manager.init();
    },
    stop: () => manager.stop(),
    getIsRunning: () => manager.getIsRunning(),
  };

  if (getEnabledOnLoad()) manager.init();

  window.addEventListener("sakuraToggle", (e: Event) => {
    const detail = (e as CustomEvent<{ enabled?: boolean }>).detail;
    if (!detail || typeof detail.enabled !== "boolean") return;
    if (detail.enabled) {
      if (!manager.getIsRunning()) manager.init();
    } else if (manager.getIsRunning()) {
      manager.stop();
    }
  });
})();
