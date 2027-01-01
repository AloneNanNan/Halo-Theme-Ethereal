<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../../utils/i18n";

  const LANGS: { code: string; icon: string; label: string }[] = [
    {
      code: "zh-CN",
      icon: "icon-[material-symbols--language-chinese-pinyin-rounded]",
      label: "简体中文",
    },
    {
      code: "zh-TW",
      icon: "icon-[material-symbols--language-chinese-cangjie-rounded]",
      label: "繁體中文",
    },
    {
      code: "en",
      icon: "icon-[material-symbols--language-gb-english-rounded]",
      label: "English",
    },
  ];

  let panelOpen = $state(false);
  let currentLang = $state("");

  function detectCurrent(): string {
    const match = document.cookie.match(/(?:^|;\s*)language=([^;]*)/);
    const value = match ? match[1].trim() : "";
    return window.__etherealLangTag(value || document.documentElement.lang);
  }

  function onDocumentClick(e: MouseEvent) {
    const target = e.target as Element | null;
    if (target && !target.closest("#language-switch, #language-panel")) {
      panelOpen = false;
    }
  }

  onMount(() => {
    currentLang = detectCurrent();
    document.addEventListener("click", onDocumentClick);
    return () => document.removeEventListener("click", onDocumentClick);
  });

  function togglePanel() {
    panelOpen = !panelOpen;
  }

  function switchLang(code: string) {
    panelOpen = false;
    if (code === detectCurrent()) return;
    if (window.__etherealLangSwitching) return;
    window.__etherealLangSwitching = true;
    window.__etherealSetLanguage(code);
    document.cookie =
      "ethereal_lang_chosen=1; path=/; max-age=31536000; samesite=Lax";
    // 服务端固定文案随 locale 变化，必须整页重载重渲染。
    // 延迟一拍：让 cookie 落定、避开点击事件与 Swup 换页过渡的竞态；
    // 用 replace 发起导航，避免个别浏览器对 reload() 的特殊缓存/bfcache 处理。
    setTimeout(function () {
      window.location.replace(window.location.href);
    }, 60);
  }
</script>

<div class="relative group" role="menu" tabindex="-1">
  <button
    aria-label={t("nav.language", "语言")}
    aria-haspopup="menu"
    aria-expanded={panelOpen}
    role="menuitem"
    class="relative btn-plain scale-animation rounded-lg h-11 w-11 active:scale-90"
    id="language-switch"
    onclick={togglePanel}
  >
    <div class="absolute inset-0 flex items-center justify-center">
      <div class="icon-[material-symbols--translate-rounded] text-[1.25rem] leading-none"></div>
    </div>
  </button>

  <div
    id="language-panel"
    role="none"
    class="float-panel absolute z-50 !top-16 -right-2 p-2"
    class:float-panel-closed={!panelOpen}
  >
    {#each LANGS as lang, i}
      <button
        role="menuitem"
        class="flex transition whitespace-nowrap items-center !justify-start w-full btn-plain scale-animation rounded-lg h-9 px-3 font-medium active:scale-95 {i < LANGS.length - 1 ? 'mb-0.5' : ''}"
        class:current-theme-btn={currentLang === lang.code}
        onclick={() => switchLang(lang.code)}
      >
        <div class="{lang.icon} text-[1.25rem] mr-3"></div>
        {lang.label}
      </button>
    {/each}
  </div>
</div>
