import type { SakuraConfig } from "./_sakura-config";
import {
  createSakuraList,
  type Sakura,
  type SakuraContext,
  type SakuraViewport,
} from "./_sakura-core";

const workerScope = self as unknown as {
  postMessage: (message: unknown, transfer?: Transferable[]) => void;
  addEventListener: (
    type: "message",
    listener: (event: MessageEvent) => void,
  ) => void;
};

interface SakuraInitMessage {
  type: "init";
  config: SakuraConfig;
  canvas: OffscreenCanvas;
  width: number;
  height: number;
  imgUrl: string;
}
interface SakuraResizeMessage {
  type: "resize";
  width: number;
  height: number;
}
interface SakuraVisibilityMessage {
  type: "visibilitychange";
  hidden: boolean;
}
type SakuraInboundMessage =
  SakuraInitMessage | SakuraResizeMessage | SakuraVisibilityMessage;

let canvas: OffscreenCanvas | null = null;
let ctx: SakuraContext | null = null;
let sakuraList: Sakura[] = [];
let rafId: number | null = null;
let img: ImageBitmap | null = null;
let isRunning = false;
let isHidden = false;
const viewport: SakuraViewport = { width: 0, height: 0 };

function reportError(scope: string, err: unknown): void {
  const message =
    err instanceof Error
      ? `${scope}: ${err.message}`
      : `${scope}: ${String(err)}`;
  workerScope.postMessage({ type: "error", message });
}

function cancelAnimation(): void {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

function clearCanvas(): void {
  if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function startAnimation(): void {
  const c = ctx;
  const cv = canvas;
  if (!c || !cv || isHidden || rafId !== null) return;
  const loop = (): void => {
    try {
      c.clearRect(0, 0, cv.width, cv.height);
      for (let i = 0; i < sakuraList.length; i++) {
        sakuraList[i].update();
        sakuraList[i].draw(c);
      }
      rafId = requestAnimationFrame(loop);
    } catch (err) {
      reportError("animate", err);
      cancelAnimation();
    }
  };
  rafId = requestAnimationFrame(loop);
}

function cleanup(): void {
  cancelAnimation();
  clearCanvas();
  if (img) {
    try {
      img.close();
    } catch {}
    img = null;
  }
  sakuraList = [];
  ctx = null;
  canvas = null;
  isRunning = false;
}

async function loadImage(url: string): Promise<ImageBitmap> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`图片加载失败: ${response.status} ${response.statusText}`);
  }
  const blob = await response.blob();
  return createImageBitmap(blob);
}

async function handleInit(msg: SakuraInitMessage): Promise<void> {
  try {
    const cfg = msg.config;
    const cv = msg.canvas;
    canvas = cv;
    viewport.width = msg.width;
    viewport.height = msg.height;
    cv.width = viewport.width;
    cv.height = viewport.height;
    const c = cv.getContext("2d");
    if (!c) throw new Error("无法获取 OffscreenCanvas 2D 上下文");
    ctx = c;

    const image = await loadImage(msg.imgUrl);
    img = image;

    sakuraList = createSakuraList(cfg, image, viewport, c);
    isRunning = true;
    if (!isHidden) startAnimation();
  } catch (err) {
    reportError("init", err);
    cleanup();
  }
}

async function handleMessage(msg: SakuraInboundMessage): Promise<void> {
  switch (msg.type) {
    case "init":
      await handleInit(msg);
      break;
    case "resize":
      viewport.width = msg.width;
      viewport.height = msg.height;
      if (canvas) {
        canvas.width = viewport.width;
        canvas.height = viewport.height;
      }
      break;
    case "visibilitychange":
      isHidden = msg.hidden;
      if (isHidden) {
        cancelAnimation();
      } else if (isRunning && rafId === null) {
        startAnimation();
      }
      break;
    default:
      break;
  }
}

workerScope.addEventListener("message", (e: MessageEvent) => {
  void handleMessage(e.data as SakuraInboundMessage);
});
