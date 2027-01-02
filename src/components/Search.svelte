<script lang="ts">
  import { onMount } from "svelte";
  import type { Hit, SearchResult } from "../types/searchResult";
  import { t } from "../utils/i18n";
  import { toast } from "../utils/toast";

  let keywordDesktop = $state("");
  let keywordMobile = $state("");
  let result = $state<Hit[]>([]);
  let isSearching = $state(false);
  let initialized = $state(false);
  let desktopTimer: number | undefined;
  let mobileTimer: number | undefined;
  let searchId = 0;
  let abortController: AbortController | null = null;

  function readSearchLanguage(): string {
    return document.documentElement.dataset.pluginLanguage || "";
  }

  const escapeHtml = (value: string) =>
    value
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  const renderHighlighted = (value?: string) => {
    const protectedValue = (value || "")
      .replace(/<mark>/gi, "\u0001")
      .replace(/<\/mark>/gi, "\u0002")
      .replace(/<[^>]*>/g, " ");
    return escapeHtml(protectedValue)
      .replaceAll("\u0001", "<mark>")
      .replaceAll("\u0002", "</mark>");
  };

  const excerptOf = (hit: Hit) => renderHighlighted(hit.description || hit.content || "");

  const togglePanel = () => {
    const panel = document.getElementById("search-panel");
    panel?.classList.toggle("float-panel-closed");
  };

  const setPanelVisibility = (show: boolean, isDesktop: boolean): void => {
    const panel = document.getElementById("search-panel");
    if (!panel || !isDesktop) return;

    if (show) {
      panel.classList.remove("float-panel-closed");
    } else {
      panel.classList.add("float-panel-closed");
    }
  };

  const search = async (keyword: string, isDesktop: boolean): Promise<void> => {
    const normalizedKeyword = keyword.trim();
    const currentSearchId = ++searchId;

    if (abortController) {
      abortController.abort();
    }
    abortController = new AbortController();

    if (!normalizedKeyword) {
      result = [];
      setPanelVisibility(false, isDesktop);
      return;
    }

    isSearching = true;

    try {
      const language = readSearchLanguage();
      const searchUrl =
        "/apis/api.halo.run/v1alpha1/indices/-/search" +
        (language ? "?language=" + encodeURIComponent(language) : "");
      const response = await fetch(searchUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          keyword: normalizedKeyword,
          highlightPreTag: "<mark>",
          highlightPostTag: "</mark>",
          limit: 20,
        }),
        signal: abortController.signal,
      });

      if (!response.ok) {
        throw new Error(`Search request failed: ${response.status}`);
      }

      const data = (await response.json()) as SearchResult;
      if (currentSearchId !== searchId) return;
      result = data.hits || [];
      setPanelVisibility(result.length > 0, isDesktop);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      console.error("Search error:", error);
      if (currentSearchId !== searchId) return;
      toast(t("search.failed", "搜索失败，请稍后再试"), "error");
      result = [];
      setPanelVisibility(false, isDesktop);
    } finally {
      if (currentSearchId === searchId) {
        isSearching = false;
      }
    }
  };

  const scheduleSearch = (keyword: string, isDesktop: boolean) => {
    const timer = isDesktop ? desktopTimer : mobileTimer;
    if (timer) {
      window.clearTimeout(timer);
    }

    const nextTimer = window.setTimeout(() => {
      search(keyword, isDesktop);
    }, 250);

    if (isDesktop) {
      desktopTimer = nextTimer;
    } else {
      mobileTimer = nextTimer;
    }
  };

  onMount(() => {
    initialized = true;
    return () => {
      if (desktopTimer) window.clearTimeout(desktopTimer);
      if (mobileTimer) window.clearTimeout(mobileTimer);
    };
  });

  $effect(() => {
    if (initialized) {
      scheduleSearch(keywordDesktop, true);
    }
  });

  $effect(() => {
    if (initialized) {
      scheduleSearch(keywordMobile, false);
    }
  });
</script>

<div
  id="search-bar"
  class="mr-2 hidden h-11 items-center rounded-lg bg-black/[0.04] transition-all hover:bg-black/[0.06] focus-within:bg-black/[0.06] dark:bg-white/5 dark:hover:bg-white/10 dark:focus-within:bg-white/10 lg:flex"
>
  <span class="icon-[material-symbols--search] pointer-events-none absolute ml-3 text-[1.25rem] text-black/50 transition dark:text-white/50"></span>
  <input
    id="search-input-desktop"
    name="search"
    placeholder={t("search.placeholder", "搜索")}
    aria-label={t("search.placeholder", "搜索")}
    bind:value={keywordDesktop}
    onfocus={() => search(keywordDesktop, true)}
    class="h-full w-40 bg-transparent pl-10 text-sm text-black/50 outline-0 transition-all active:w-60 focus:w-60 dark:text-white/50"
  />
</div>

<button
  onclick={togglePanel}
  aria-label={t("search.panel", "Search Panel")}
  id="search-switch"
  class="btn-plain scale-animation h-11 w-11 rounded-lg active:scale-90 lg:!hidden"
  type="button"
>
  <span class="icon-[material-symbols--search] text-[1.25rem]"></span>
</button>

<div
  id="search-panel"
  class="float-panel search-panel float-panel-closed absolute left-4 right-4 top-20 rounded-2xl p-2 shadow-2xl md:left-[unset] md:w-[30rem]"
>
  <div
    id="search-bar-inside"
    class="relative flex h-11 items-center rounded-xl bg-black/[0.04] transition-all hover:bg-black/[0.06] focus-within:bg-black/[0.06] dark:bg-white/5 dark:hover:bg-white/10 dark:focus-within:bg-white/10 lg:hidden"
  >
    <span class="icon-[material-symbols--search] pointer-events-none absolute ml-3 text-[1.25rem] text-black/50 transition dark:text-white/50"></span>
    <input
      id="search-input-mobile"
      name="search"
      placeholder={t("search.placeholder", "搜索")}
      aria-label={t("search.placeholder", "搜索")}
      bind:value={keywordMobile}
      class="absolute inset-0 bg-transparent pl-10 text-sm text-black/50 outline-0 dark:text-white/50"
    />
  </div>

  <div class="overflow-y-auto" style="max-height: calc(100vh - 132px)">
    {#if isSearching}
      <div class="px-3 py-3 text-sm text-50">{t("search.loading", "搜索中...")}</div>
    {:else if (keywordDesktop || keywordMobile) && result.length === 0}
      <div class="px-3 py-3 text-sm text-50">{t("search.noResults", "没有搜索结果")}</div>
    {/if}

    {#each result as item}
      <a
        href={item.permalink}
        class="group block rounded-xl px-3 py-2 text-lg transition first-of-type:mt-2 hover:bg-(--btn-plain-bg-hover) active:bg-(--btn-plain-bg-active) lg:first-of-type:mt-0"
      >
        <div
          class="flex items-center gap-x-1 font-bold text-90 transition group-hover:text-(--primary)"
        >
          <span class="min-w-0 break-words">{@html renderHighlighted(item.title)}</span>
          <span
            class="icon-[fa6-solid--chevron-right] shrink-0 text-[0.75rem] text-(--primary) transition"></span
          >
        </div>
        <div class="text-sm text-50 transition">
          {@html excerptOf(item)}
        </div>
      </a>
    {/each}
  </div>
</div>

<style>
  input:focus-visible {
    outline: 2px solid var(--primary);
    outline-offset: -2px;
    border-radius: 0.5rem;
  }


</style>
