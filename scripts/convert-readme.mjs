// @ts-check
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const SOURCE = new URL("../README.md", import.meta.url);
const TARGET = new URL("../README-Halo.md", import.meta.url);

try {
  const readme = await readFile(SOURCE, "utf8");

  const converted = readme.replace(
    /<picture\b[^>]*>([\s\S]*?)<\/picture>/gi,
    (match, content) => {
      const imgMatch = content.match(/<img\b[^>]*>/i);
      return imgMatch ? imgMatch[0] : match;
    },
  );

  await writeFile(TARGET, converted, "utf8");
  console.log(`✅ 已成功转换并写入 ${fileURLToPath(TARGET)}`);
} catch (err) {
  console.error("❌ 转换失败:", /** @type {Error} */ (err).message);
  process.exitCode = 1;
}
