/**
 * 响应式图片与 Banner 媒体变量的 Thymeleaf 表达式生成。
 * 缩略图统一走 Halo 官方 thumbnail.gen(uri, size)（Halo 2.19+，档位 s/m/l/xl =
 * 400/800/1200/1600），主题不再自己拼图片 URL 参数；外部图床的图片由 Halo 重定向回原图。
 * Astro 不对含 ${...} 的属性值做插值，故表达式必须由本文件生成后以纯属性输出。
 */

type ThumbTier = readonly [size: string, width: number];

const THUMB_TIERS: readonly ThumbTier[] = [
  ["s", 400],
  ["m", 800],
  ["l", 1200],
  ["xl", 1600],
];

const CARD_TIERS: readonly ThumbTier[] = THUMB_TIERS.slice(0, 2);

const ORIGINAL_SRCSET_WIDTH = 3840;

/**
 * 生成 srcset 的完整 Thymeleaf 表达式（含 ${...}）：逐档调用 thumbnail.gen 拼成候选串，
 * URL 为空时返回 null（Thymeleaf 会移除属性），避免对空地址调用缩略图接口。
 * 用 SpEL 拼接而不是 |...| 字面量替换：字面量替换无法在外层套空值三元。
 * @param urlToken 图片 URL 的 Thymeleaf token（"rawSrc" / "img" / "post.spec.cover"）
 * @param tiers 使用的档位（卡片传 CARD_TIERS）
 * @param withOriginal 末尾追加原图档（仅全宽 Banner 需要）
 */
function thumbSrcset(
  urlToken: string,
  tiers: readonly ThumbTier[] = THUMB_TIERS,
  withOriginal = false,
): string {
  const candidates = tiers.map(
    ([size, width]) =>
      "thumbnail.gen(" + urlToken + ", '" + size + "') + ' " + width + "w'",
  );
  if (withOriginal) {
    candidates.push(urlToken + " + ' " + ORIGINAL_SRCSET_WIDTH + "w'");
  }
  return (
    "${#strings.isEmpty(" +
    urlToken +
    ") ? null : " +
    candidates.join(" + ', ' + ") +
    "}"
  );
}

export function bannerSrcsetExpr(): string {
  return thumbSrcset("rawSrc", THUMB_TIERS, true);
}

export function carouselSrcsetExpr(): string {
  return thumbSrcset("img");
}

export function carouselImgSrcExpr(): string {
  return "${img}";
}

export function cardCoverSrcsetExpr(): string {
  return thumbSrcset("post.spec.cover", CARD_TIERS);
}

export function cardCoverSrcExpr(): string {
  return "${post.spec.cover}";
}

export function postCoverSrcsetExpr(): string {
  return thumbSrcset("post.spec.cover");
}

export function postCoverSrcExpr(): string {
  return "${post.spec.cover}";
}

export function bannerModeThWith(): string {
  return (
    "bannerMode=${#strings.defaultString(theme.config?.layout?.bannerLayout?.displayMode, 'banner')}, " +
    "bannerHasMedia=${bannerMode == 'banner' or bannerMode == 'fullscreen'}"
  );
}

export function bannerThWith(): string {
  const src =
    "#strings.defaultString(theme.config?.style?.bannerStyle?.src, '')";
  return (
    bannerMediaVars(src, "theme.config?.style?.bannerStyle?.mode ?: 'single'") +
    ", " +
    bannerMobileVars() +
    // 关闭展示时横幅容器仍会渲染（访客可在样式面板重新打开），只能靠懒加载避免下载。
    ", bannerDeferred=${mobileActive or bannerMode == 'disabled'}"
  );
}

export function bannerMobileThWith(): string {
  return bannerMediaVars("mobileSrc", "mobileMode");
}

function bannerMediaVars(srcExpr: string, modeExpr: string): string {
  return (
    "mode=${" +
    modeExpr +
    "}, " +
    "rawSrc=${" +
    srcExpr +
    "}, " +
    "isVideo=${mode == 'single' and " +
    "(" +
    urlEndsWith(srcExpr, ".mp4") +
    " or " +
    urlEndsWith(srcExpr, ".webm") +
    ")}"
  );
}

function bannerMobileVars(): string {
  const mobileSrc = "theme.config?.style?.bannerStyle?.mobile?.src";
  return (
    "useMobileSrc=${theme.config?.style?.bannerStyle?.useMobileSrc == true}, " +
    "mobileMode=${theme.config?.style?.bannerStyle?.mobile?.mode ?: 'single'}, " +
    "mobileSrc=${#strings.defaultString(" +
    mobileSrc +
    ", '')}, " +
    "mobileImages=${theme.config?.style?.bannerStyle?.mobile?.images}, " +
    "mobileIsVideo=${mobileMode == 'single' and (" +
    urlEndsWith(mobileSrc, ".mp4") +
    " or " +
    urlEndsWith(mobileSrc, ".webm") +
    ")}, " +
    "mobileActive=${useMobileSrc and ((mobileMode == 'single' and !#strings.isEmpty(mobileSrc)) or (mobileMode == 'carousel' and !#lists.isEmpty(mobileImages)))}"
  );
}

/**
 * 生成「去掉 URL 查询串」的 Thymeleaf 表达式：判断视频扩展名要先清参数，
 * 否则带 ? 的地址判不出结尾。
 * 陷阱：`#strings.substringBefore(url, '?')` 对不含 '?' 的 URL 返回 null（会中断
 * 服务端渲染），必须先 contains 再调用。
 */
function withoutQuery(urlExpr: string): string {
  return (
    "(#strings.contains(" +
    urlExpr +
    ", '?') ? #strings.substringBefore(" +
    urlExpr +
    ", '?') : " +
    urlExpr +
    ")"
  );
}

function urlEndsWith(urlExpr: string, ext: string): string {
  const url = "#strings.defaultString(" + urlExpr + ", '')";
  return (
    "#strings.endsWith(#strings.toLowerCase(" +
    withoutQuery(url) +
    "), '" +
    ext +
    "')"
  );
}
