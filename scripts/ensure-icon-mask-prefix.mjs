// @ts-check
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ICON_MARKER = /--svg:\s*url\(\s*["']?data:image\/svg\+xml/;
const ICON_RULE =
  /([^{}]+)\{([^{}]*--svg:\s*url\(\s*["']?data:image\/svg\+xml[^{}]*)\}/g;
/** 必须具备的 -webkit- 前缀声明（值即 iconify 插件本意，缺失时按此补齐） */
const REQUIRED = [
  ["-webkit-mask-image", "var(--svg)"],
  ["-webkit-mask-size", "100% 100%"],
  ["-webkit-mask-repeat", "no-repeat"],
];

/**
 * 给一段 CSS（或内嵌了 <style> 的 HTML）里的 iconify 图标规则补齐缺失的 -webkit- 声明
 * @param {string} content
 * @returns {{ content: string, rules: number, patched: number, added: string[] }}
 */
function patchMaskPrefixes(content) {
  let rules = 0;
  let patched = 0;
  const added = new Set();
  const out = content.replace(ICON_RULE, (match, selector, body) => {
    rules++;
    const missing = REQUIRED.filter(([prop]) => !body.includes(prop + ":"));
    if (missing.length === 0) return match;
    const separator = /[;{]\s*$/.test(body) ? "" : ";";
    const additions = missing
      .map(([prop, value]) => `${prop}:${value};`)
      .join("");
    const nextBody = `${body}${separator}${additions}`;
    // 断言：新增声明必须落在声明边界上，否则抛错中断构建，避免静默产出非法 CSS
    for (const [prop] of missing) {
      if (!new RegExp(`(?:^|[;{])\\s*${prop}:`).test(nextBody)) {
        throw new Error(
          `[icon-mask-prefix] 补丁插入点非法（选择器：${selector.trim()}）`,
        );
      }
      added.add(prop);
    }
    patched++;
    return `${selector}{${nextBody}}`;
  });
  return { content: out, rules, patched, added: [...added] };
}

/**
 * 扫描 outDir 下的 assets/*.css 与页面 *.html，补齐 iconify 图标遮罩的 -webkit- 前缀
 * @param {string} outDir 构建输出根目录（astro outDir，即 templates/）
 * @param {string} [assetsName] 输出目录下的静态资源子目录名（与 astro.config 的 build.assets 一致）
 * @returns {Promise<{files: number, rules: number, patched: number}>}
 */
export async function ensureIconMaskPrefixInDir(outDir, assetsName = "assets") {
  const result = { files: 0, rules: 0, patched: 0 };
  const patchedFiles = [];
  const addedProps = new Set();

  /** @type {{ dir: string, ext: string, label: string }[]} */
  const targets = [
    { dir: join(outDir, assetsName), ext: ".css", label: "CSS" },
    { dir: outDir, ext: ".html", label: "HTML" },
  ];

  for (const { dir, ext, label } of targets) {
    let entries;
    try {
      entries = await readdir(dir);
    } catch {
      continue;
    }
    for (const name of entries) {
      if (!name.endsWith(ext)) continue;
      const file = join(dir, name);
      const content = await readFile(file, "utf8");
      if (!ICON_MARKER.test(content)) continue;
      const {
        content: fixed,
        rules,
        patched,
        added,
      } = patchMaskPrefixes(content);
      result.rules += rules;
      if (patched === 0) continue;
      result.patched += patched;
      result.files++;
      for (const prop of added) addedProps.add(prop);
      patchedFiles.push(`${label} ${name}（${patched} 条）`);
      await writeFile(file, fixed);
    }
  }

  if (result.rules === 0) {
    console.log("[icon-mask-prefix] 未发现 iconify 图标遮罩规则，跳过");
    return result;
  }
  if (result.patched > 0) {
    console.warn(
      `[icon-mask-prefix] ⚠️ 产物缺少 ${[...addedProps].join(" / ")}，已兜底补回 ${result.patched} 条规则：` +
        `${patchedFiles.join("、")}\n` +
        "[icon-mask-prefix]    说明本次构建链裁掉了前缀（Chromium<120 会据此裁切图标），产物已修正；" +
        "若持续出现请检查 Tailwind/Lightning CSS 目标浏览器设置。",
    );
  } else {
    console.log(
      `[icon-mask-prefix] 图标遮罩 -webkit- 前缀齐全（${result.rules} 条规则）`,
    );
  }
  return result;
}

if (
  process.argv[1] &&
  resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1])
) {
  const outDir = process.argv[2] ?? "templates";
  ensureIconMaskPrefixInDir(outDir).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
