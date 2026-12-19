import type { AstroIntegration } from "@swup/astro";

declare global {
  interface Window {
    swup: AstroIntegration;
    __etherealOriginalHistory?: {
      pushState?: History["pushState"];
      replaceState?: History["replaceState"];
    };
    __etherealSwupHandlersBound?: boolean;
    SearchWidget?: {
      open: () => void;
    };
    __themeConfig?: unknown;
    __etherealQRState?: "loading" | "loaded" | "failed";
    __etherealQRCallbacks?: (() => void)[] | null;
    __etherealSyncCurrentPostUrl?: () => void;
    __etherealSyncCurrentPostUrlBound?: boolean;
    __fullscreenHeroBound?: boolean;
    __sakuraInitialized?: boolean;
    __etherealSakura?: {
      init: () => void;
      stop: () => void;
      getIsRunning: () => boolean;
    };
    __userPanelBound?: boolean;
    __userPanelSwupBound?: boolean;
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
      open?: () => void;
      switchLabel?: string;
    };
  }
}
