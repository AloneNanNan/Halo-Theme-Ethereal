// @ts-check
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { transform } from "esbuild";

const SCRIPT = /<script([^>]*)>([\s\S]*?)<\/script([^>]*)>/gi;

const MIN_BYTES = 400;

const THYMELEAF_INLINE = /\/\*\[[\[(#/]|\[\(\$\{/;

/**
 * 判断某个 <script> 块能否安全压缩。
 * 属性里出现会触发 Thymeleaf 解析的 th:* / data-th-*，或块内出现内联语法，都不能压。
 * @param {string} attrs 开始标签的属性串（含前导空白）
 * @param {string} body 标签之间的脚本正文
 */
function isCompressible(attrs, body) {
  if (/\bsrc\s*=/i.test(attrs)) return false;
  if (
    /\btype\s*=/i.test(attrs) &&
    !/\btype\s*=\s*["']text\/javascript["']/i.test(attrs)
  ) {
    return false;
  }
  if (/\bdata-th-[a-z-]+/i.test(attrs)) return false;
  const thAttrs = attrs.match(/\bth:[a-z-]+/g) ?? [];
  const hasParsedTh = thAttrs.some(
    (name) => !new RegExp(`${name}\\s*=\\s*["']none["']`).test(attrs),
  );
  if (hasParsedTh) return false;
  if (THYMELEAF_INLINE.test(body)) return false;
  return body.length >= MIN_BYTES;
}

/**
 * 压缩单个 HTML 字符串里的全部可压内联脚本。
 * @param {string} html
 * @returns {Promise<{ html: string; count: number; saved: number }>}
 */
async function minifyHtml(html) {
  const matches = [...html.matchAll(SCRIPT)];
  if (matches.length === 0) return { html, count: 0, saved: 0 };
  let out = "";
  let cursor = 0;
  let count = 0;
  let saved = 0;
  for (const match of matches) {
    const [full, attrs, body, closeAttrs] = match;
    const start = match.index ?? 0;
    out += html.slice(cursor, start);
    cursor = start + full.length;
    if (isCompressible(attrs, body)) {
      try {
        const result = await transform(body, {
          minify: true,
          target: ["es2015"],
          legalComments: "none",
          charset: "utf8",
        });
        out += `<script${attrs}>${result.code}</script${closeAttrs}>`;
        count++;
        saved += Buffer.byteLength(body) - Buffer.byteLength(result.code);
        continue;
      } catch {}
    }
    out += full;
  }
  out += html.slice(cursor);
  return { html: out, count, saved };
}

/**
 * @param {string} dirPath
 * @returns {Promise<{ files: number; count: number; saved: number }>}
 */
async function minifyDir(dirPath) {
  let files = 0;
  let count = 0;
  let saved = 0;
  let entries;
  try {
    entries = await readdir(dirPath, { withFileTypes: true });
  } catch {
    console.warn(`[minify-inline] 目录不存在，跳过：${dirPath}`);
    return { files, count, saved };
  }
  for (const entry of entries) {
    const file = join(dirPath, entry.name);
    if (entry.isDirectory()) {
      const sub = await minifyDir(file);
      files += sub.files;
      count += sub.count;
      saved += sub.saved;
      continue;
    }
    if (!entry.name.endsWith(".html")) continue;
    const html = await readFile(file, "utf8");
    const result = await minifyHtml(html);
    if (result.html !== html) {
      await writeFile(file, result.html);
      files++;
      count += result.count;
      saved += result.saved;
    }
  }
  return { files, count, saved };
}

/** @param {string} dirPath */
export async function minifyInlineScriptsInDir(dirPath) {
  const { files, count, saved } = await minifyDir(dirPath);
  console.log(
    `[minify-inline] 压缩 ${count} 段内联脚本，省下 ${(saved / 1024).toFixed(1)} KB（${files} 个 HTML）`,
  );
  return { files, count, saved };
}

if (
  process.argv[1] &&
  resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1])
) {
  const dir = process.argv[2] ?? "templates";
  minifyInlineScriptsInDir(dir).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
