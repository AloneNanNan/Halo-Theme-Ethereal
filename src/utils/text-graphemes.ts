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
