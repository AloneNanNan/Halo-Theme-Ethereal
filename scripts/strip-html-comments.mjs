// @ts-check
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PROTECTED =
  /(<script\b[\s\S]*?<\/script[^>]*>|<style\b[\s\S]*?<\/style[^>]*>)/gi;
const COMMENT = /<!--[\s\S]*?(?:-->|$)/g;

/**
 * @param {string} dirPath
 * @returns {Promise<{ files: number; comments: number }>}
 */
async function stripDir(dirPath) {
  let files = 0;
  let comments = 0;
  let entries;
  try {
    entries = await readdir(dirPath, { withFileTypes: true });
  } catch {
    console.warn(`[strip-comments] 目录不存在，跳过：${dirPath}`);
    return { files, comments };
  }
  for (const entry of entries) {
    const file = join(dirPath, entry.name);
    if (entry.isDirectory()) {
      const sub = await stripDir(file);
      files += sub.files;
      comments += sub.comments;
      continue;
    }
    if (!entry.name.endsWith(".html")) continue;
    const html = await readFile(file, "utf8");
    const parts = html.split(PROTECTED);
    let removed = 0;
    const stripped = parts
      .map((seg, i) => {
        if (i % 2 === 1) return seg;
        const matched = seg.match(COMMENT);
        if (matched) removed += matched.length;
        return seg.replace(COMMENT, "");
      })
      .join("");
    if (stripped !== html) {
      await writeFile(file, stripped);
      files++;
      comments += removed;
    }
  }
  return { files, comments };
}

/** @param {string} dirPath */
export async function stripHtmlCommentsInDir(dirPath) {
  const { files, comments } = await stripDir(dirPath);
  console.log(`[strip-comments] 剥离 ${comments} 条注释（${files} 个 HTML）`);
  return { files, comments };
}

if (
  process.argv[1] &&
  resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1])
) {
  const dir = process.argv[2] ?? "templates";
  stripHtmlCommentsInDir(dir).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
