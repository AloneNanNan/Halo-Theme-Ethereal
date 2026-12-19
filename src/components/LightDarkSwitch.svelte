<script lang="ts">
  import { AUTO_MODE, DARK_MODE, LIGHT_MODE } from "../constants/constants.ts";

  import {
    applyThemeToDocument,
    getStoredTheme,
    resolveSchemeDark,
    setTheme,
  } from "../utils/setting-utils.ts";
  import { runThemeTransition } from "../utils/theme-transition.ts";
  import { onMount } from "svelte";
  import type { LIGHT_DARK_MODE } from "../types/config.ts";
  import { t } from "../utils/i18n";

  let mode: LIGHT_DARK_MODE = $state(AUTO_MODE);
  let panelOpen = $state(false);
  let schemeSwitchBtn = $state<HTMLButtonElement>();

  function onDocumentClick(e: MouseEvent) {
    const target = e.target as Element | null;
    if (target && !target.closest("#scheme-switch, #light-dark-panel")) {
      panelOpen = false;
    }
  }

  onMount(() => {
    mode = getStoredTheme();
    const darkModePreference = window.matchMedia("(prefers-color-scheme: dark)");
    const changeThemeWhenSchemeChanged: Parameters<
      typeof darkModePreference.addEventListener<"change">
    >[1] = (_e) => {
      applyThemeToDocument(mode);
    };
    darkModePreference.addEventListener("change", changeThemeWhenSchemeChanged);
    document.addEventListener("click", onDocumentClick);
    return () => {
      darkModePreference.removeEventListener(
        "change",
        changeThemeWhenSchemeChanged,
      );
      document.removeEventListener("click", onDocumentClick);
    };
  });

  function togglePanel() {
    panelOpen = !panelOpen;
  }

  function switchScheme(newMode: LIGHT_DARK_MODE) {
    panelOpen = false;
    if (newMode === mode) {
      return;
    }
    mode = newMode;
    const actualDark = document.documentElement.classList.contains("dark");
    if (resolveSchemeDark(newMode) === actualDark) {
      setTheme(newMode, true);
      return;
    }
    const rect = schemeSwitchBtn?.getBoundingClientRect();
    const origin = rect
      ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      : undefined;
    runThemeTransition(() => {
      setTheme(newMode, true);
    }, origin);
  }
</script>

<div class="relative group" role="menu" tabindex="-1">
  <button bind:this={schemeSwitchBtn} aria-label={t("nav.lightDark", "Light/Dark Mode")} aria-haspopup="menu" aria-expanded={panelOpen} role="menuitem" class="relative btn-plain scale-animation rounded-lg h-11 w-11 active:scale-90" id="scheme-switch" onclick={togglePanel}>
    <div class="absolute inset-0 flex items-center justify-center" class:opacity-0={mode !== LIGHT_MODE}>
      <div class="icon-[material-symbols--wb-sunny-outline-rounded] text-[1.25rem] leading-none"></div>
    </div>
    <div class="absolute inset-0 flex items-center justify-center" class:opacity-0={mode !== DARK_MODE}>
      <div class="icon-[material-symbols--dark-mode-outline-rounded] text-[1.25rem] leading-none"></div>
    </div>
    <div class="absolute inset-0 flex items-center justify-center" class:opacity-0={mode !== AUTO_MODE}>
      <div class="icon-[material-symbols--radio-button-partial] text-[1.25rem] leading-none"></div>
    </div>
  </button>

  <div id="light-dark-panel" role="none" class="float-panel absolute z-50 !top-16 -right-2 p-2" class:float-panel-closed={!panelOpen}>
    <button role="menuitem" class="flex transition whitespace-nowrap items-center !justify-start w-full btn-plain scale-animation rounded-lg h-9 px-3 font-medium active:scale-95 mb-0.5"
            class:current-theme-btn={mode === LIGHT_MODE}
            onclick={() => switchScheme(LIGHT_MODE)}
    >
      <div class="icon-[material-symbols--wb-sunny-outline-rounded] text-[1.25rem] mr-3"></div>
      {t("theme.light", "亮色")}
    </button>
    <button role="menuitem" class="flex transition whitespace-nowrap items-center !justify-start w-full btn-plain scale-animation rounded-lg h-9 px-3 font-medium active:scale-95 mb-0.5"
            class:current-theme-btn={mode === DARK_MODE}
            onclick={() => switchScheme(DARK_MODE)}
    >
      <div class="icon-[material-symbols--dark-mode-outline-rounded] text-[1.25rem] mr-3"></div>
      {t("theme.dark", "暗色")}
    </button>
    <button role="menuitem" class="flex transition whitespace-nowrap items-center !justify-start w-full btn-plain scale-animation rounded-lg h-9 px-3 font-medium active:scale-95"
            class:current-theme-btn={mode === AUTO_MODE}
            onclick={() => switchScheme(AUTO_MODE)}
    >
      <div class="icon-[material-symbols--radio-button-partial] text-[1.25rem] mr-3"></div>
      {t("theme.system", "系统")}
    </button>
  </div>
</div>
