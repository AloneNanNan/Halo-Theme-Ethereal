// 文本按字素簇切分：打字机逐字显示与摘要截断共用，避免按 UTF-16 码元切开 emoji / 组合字符
// 产生孤立代理项（渲染为 �）。优先 Intl.Segmenter，不支持时退化为按码点切分。
type GraphemeSegmenter = {
  segment(input: string): Iterable<{ segment: string }>;
};
type GraphemeSegmenterCtor = new (
  locales?: string | string[],
  options?: { granularity: "grapheme" },
) => GraphemeSegmenter;

let cachedSegmenter: GraphemeSegmenter | null | undefined;

function getSegmenter(): GraphemeSegmenter | null {
  if (cachedSegmenter !== undefined) return cachedSegmenter;
  try {
    const ctor = (Intl as unknown as { Segmenter?: GraphemeSegmenterCtor })
      .Segmenter;
    cachedSegmenter = ctor
      ? new ctor(undefined, { granularity: "grapheme" })
      : null;
  } catch {
    cachedSegmenter = null;
  }
  return cachedSegmenter;
}

export function splitGraphemes(text: string): string[] {
  if (!text) return [];
  const segmenter = getSegmenter();
  if (segmenter) {
    const out: string[] = [];
    for (const part of segmenter.segment(text)) out.push(part.segment);
    return out;
  }
  return Array.from(text);
}
