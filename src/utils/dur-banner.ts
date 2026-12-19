export function readDurBannerMs(root: HTMLElement): number {
  const raw = getComputedStyle(root).getPropertyValue("--dur-banner").trim();
  const n = parseFloat(raw);
  if (!Number.isFinite(n) || n <= 0) return 700;
  return raw.endsWith("ms") ? n : n * 1000;
}
