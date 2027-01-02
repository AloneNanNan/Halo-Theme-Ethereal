declare const ASSET_VERSION: string;

interface Window {
  __etherealI18n?: (key: string, fallback: string) => string;
  __etherealLangTag?: (lang: string) => string;
  __etherealSetLanguage?: (lang: string) => void;
  __etherealBigNum?: (
    num: number,
    unitKey: string,
    unitFallback?: string,
  ) => string;
  __etherealLangSwitching?: boolean;
  __etherealTocPopup?: {
    open: () => void;
    close: () => void;
    toggle: () => void;
  };
  __etherealFloatingControlsReposition?: () => void;
  __etherealToast?: (
    message: string,
    type?: "info" | "success" | "error",
  ) => void;
}

declare namespace astroHTML.JSX {
  interface HTMLAttributes {
    "th:each"?: string;
    "th:action"?: string;
    "th:href"?: string;
    "th:text"?: string;
    "th:if"?: string;
    "th:unless"?: string;
    "th:utext"?: string;
    "th:src"?: string;
    "th:srcset"?: string;
    "th:media"?: string;
    "th:with"?: string;
    "th:target"?: string;
    "th:content"?: string;
    "th:lang"?: string;
    "th:dir"?: string;
    "th:hreflang"?: string;
    "th:classappend"?: string;
    "xmlns:th"?: string;
    "th:inline"?: string;
    "th:replace"?: string;
    "th:alt"?: string;
    "th:style"?: string;
    "th:attr"?: string;
    "th:datetime"?: string;
    "th:title"?: string;
    "th:placeholder"?: string;
    "th:maxlength"?: string;
    "th:class"?: string;
    "th:switch"?: string;
    "th:case"?: string;
    "th:block"?: string;
    "th:remove"?: string;
    "th:fragment"?: string;
    "th:name"?: string;
    "th:id"?: string;
    "th:onclick"?: string;
    "th:aria-label"?: string;
    "th:aria-current"?: string;
    "th:data-count"?: string;
    "th:data-hue"?: string;
    "th:data-hue-fixed"?: string;
    "th:data-fullscreen-layout"?: string;
    "th:data-color-scheme"?: string;
    "th:data-text"?: string;
    "th:data-submenu-id"?: string;
    "th:data-empty-text"?: string;
    "th:data-theme-anim-style"?: string;
    "th:data-multilingual"?: string;
    "th:data-plugin-language"?: string;
    "th:data-greet-morning"?: string;
    "th:data-greet-noon"?: string;
    "th:data-greet-afternoon"?: string;
    "th:data-greet-evening"?: string;
    "th:data-greet-late"?: string;
    "th:data-home-url"?: string;
    "th:data-copy-url"?: string;
    "sec:authorize"?: string;
  }
}
