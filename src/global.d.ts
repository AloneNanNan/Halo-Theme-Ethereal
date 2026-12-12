import type { AstroIntegration } from "@swup/astro";

declare global {
  interface Window {
    // type from '@swup/astro' is incorrect
    swup: AstroIntegration;
    __etherealOriginalHistory?: {
      pushState?: History["pushState"];
      replaceState?: History["replaceState"];
    };
    __etherealSwupHandlersBound?: boolean;
    SearchWidget?: {
      open: () => void;
    };
    // #theme-config JSON 解析缓存。utils/theme-config.ts 与 scripts/assets/_theme-config.ts
    // 共用此键：app 主 bundle 与经典脚本各存一份模块，只能靠 window 共享前端写回的最新配置
    __themeConfig?: unknown;
    // 分享海报 qrcode.bundle.js 懒加载状态（scripts/assets/post-share.ts）
    __etherealQRState?: "loading" | "loaded" | "failed";
    __etherealQRCallbacks?: (() => void)[] | null;
    // 当前文章 URL 同步（scripts/assets/post-share.ts）
    __etherealSyncCurrentPostUrl?: () => void;
    __etherealSyncCurrentPostUrlBound?: boolean;
    // 全屏沉浸（hero）滚动脚本防重复绑定标记（scripts/assets/fullscreen-hero.ts）
    __fullscreenHeroBound?: boolean;
    // 樱花特效（scripts/assets/sakura.ts）：初始化守卫 + 管理器调试/扩展入口
    __sakuraInitialized?: boolean;
    __etherealSakura?: {
      init: () => void;
      stop: () => void;
      getIsRunning: () => boolean;
    };
    // 账户面板（scripts/assets/user-panel.ts）防重复绑定标记
    __userPanelBound?: boolean;
    __userPanelSwupBound?: boolean;
    // 状态展示能力桥接（utils/profile-status.ts 注入）：账户面板复用同一套状态数据与
    // 切换模态框，缺失（插件页没有 app.ts）时面板隐藏状态区
    __etherealStatusApi?: {
      options: Array<{
        key: string;
        label: string;
        defaultText: string;
        iconClass: string;
        colorClass: string;
        animClass: string;
      }>;
      text: (key: string) => string;
      /** 打开状态切换模态框（账户面板胶囊复用同一入口） */
      open?: () => void;
      /** 「切换当前状态」文案，用于胶囊的无障碍标签 */
      switchLabel?: string;
    };
  }
}
