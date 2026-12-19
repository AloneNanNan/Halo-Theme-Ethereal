// @ts-check
import { defineConfig } from "astro/config";
import fs from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import swup from "@swup/astro";

import { stripHtmlCommentsInDir } from "./scripts/strip-html-comments.mjs";
import { minifyInlineScriptsInDir } from "./scripts/minify-inline-scripts.mjs";
import { ensureIconMaskPrefixInDir } from "./scripts/ensure-icon-mask-prefix.mjs";
import {
  compileAssets,
  copyVendorAssets,
  compressAssetsInDir,
} from "./scripts/build-assets.mjs";

import Icons from "unplugin-icons/vite";
import svelte from "@astrojs/svelte";
import icon from "astro-icon";

const themeYaml = fs.readFileSync(
  new URL("./theme.yaml", import.meta.url),
  "utf8",
);
const themeVersion =
  (themeYaml.match(/^[ \t]*version:\s*["']?([^"'\r\n]+)["']?/m) ||
    [])[1]?.trim() || "0.0.0";

/** @type {import("astro").AstroIntegration} */
const stripHtmlComments = {
  name: "strip-html-comments",
  hooks: {
    "astro:build:done": async ({ dir }) => {
      await stripHtmlCommentsInDir(fileURLToPath(dir));
    },
  },
};

/** @type {import("astro").AstroIntegration} */
const minifyInlineScripts = {
  name: "minify-inline-scripts",
  hooks: {
    "astro:build:done": async ({ dir }) => {
      await minifyInlineScriptsInDir(fileURLToPath(dir));
    },
  },
};

/** @type {import("astro").AstroIntegration} */
const ensureIconMaskPrefix = {
  name: "ensure-icon-mask-prefix",
  hooks: {
    "astro:build:done": async ({ dir }) => {
      await ensureIconMaskPrefixInDir(fileURLToPath(dir));
    },
  },
};

/** @type {import("astro").AstroIntegration} */
const buildAssets = {
  name: "build-assets",
  hooks: {
    "astro:build:start": async () => {
      await compileAssets();
      await copyVendorAssets();
      const names = await fs.promises.readdir(
        join(fileURLToPath(new URL("./public/assets/", import.meta.url))),
      );
      publicAssetJs = names.filter((f) => f.endsWith(".js"));
    },
    "astro:build:done": async ({ dir }) => {
      await compressAssetsInDir(
        join(fileURLToPath(dir), "assets"),
        publicAssetJs,
      );
    },
  },
};

/** @type {string[]} */
let publicAssetJs = [];

export default defineConfig({
  base: "/themes/Ethereal",
  build: {
    assets: "assets",
    format: "file",
  },
  outDir: "./templates",
  integrations: [
    stripHtmlComments,
    buildAssets,
    minifyInlineScripts,
    ensureIconMaskPrefix,
    swup({
      theme: false,
      animationClass: "transition-swup-",
      // the default value `transition-` cause transition delay
      // when the Tailwind class `transition-all` is used
      // 两侧栏本身都**不是**容器（换页不更新）：小组件全是全局配置，不做替换能省掉
      // 每页重跑脚本（音乐播放器重建、天气重复扫描、一言换句）与状态重置；唯一「按页
      // 变化」的内容是目录，故只为目录各留一个槽位容器：#sidebar-toc / #right-sidebar-toc。
      // ⚠️ 容器必须在每个主题页存在，否则 app.ts 的 page:load 守卫会让整站换页 abort
      containers: [
        "#swup-container",
        "#toc-container",
        "#toc-popup",
        "#sidebar-toc",
        "#right-sidebar-toc",
      ],
      smoothScrolling: /** @type {any} */ ({
        animateScroll: {
          betweenPages: true,
          samePageWithHash: true,
          samePage: true,
        },
      }),
      cache: false,
      accessibility: true,
      updateHead: true,
      updateBodyClass: false,
      globalInstance: true,
      ignore: ["/login", "/logout", "/register", "/console", "/uc", "/admin"],
    }),
    icon({
      include: {
        mdi: ["comment-text-outline"],
        "material-symbols": [
          "close-rounded",
          "home-outline-rounded",
          "keyboard-arrow-up-rounded",
          "format-list-bulleted-rounded",
        ],
      },
    }),
    svelte(),
  ],
  vite: {
    define: {
      ASSET_VERSION: JSON.stringify(themeVersion),
    },
    plugins: [tailwindcss(), Icons()],
  },
});
