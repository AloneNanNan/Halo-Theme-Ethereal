// @ts-check
import { spawnSync } from "node:child_process";
import { rename } from "node:fs/promises";
import { join } from "node:path";

const DEV_YAML = ["pnpm-lock.yaml", "pnpm-workspace.yaml"];

const moved = [];
for (const name of DEV_YAML) {
  try {
    await rename(
      join(process.cwd(), name),
      join(process.cwd(), `.${name}.bak`),
    );
    moved.push(name);
  } catch (err) {
    if (/** @type {{ code?: string }} */ (err).code !== "ENOENT") throw err;
  }
}
try {
  const result = spawnSync("theme-package", { stdio: "inherit", shell: true });
  process.exitCode = result.status ?? 1;
} finally {
  for (const name of moved) {
    await rename(
      join(process.cwd(), `.${name}.bak`),
      join(process.cwd(), name),
    );
  }
}
