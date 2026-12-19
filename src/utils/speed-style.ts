export const SPEED_CUSTOM_DEFAULTS = {
  swup: 200,
  entry: 300,
  entryStep: 50,
  entryMax: 400,
  contentDelay: 150,
  scroll: 700,
  float: 350,
  banner: 700,
  carouselTransition: 700,
} as const;

export function speedCustomStyleThWith(): string {
  return (
    "sc=${theme.config?.style?.animationSpeed?.speedCustom ?: {}}, " +
    "isCustom=${theme.config?.style?.animationSpeed?.speedTier == 'custom'}"
  );
}

export function speedCustomStyleThExpr(): string {
  const {
    swup,
    entry,
    entryStep,
    entryMax,
    contentDelay,
    scroll,
    float,
    banner,
    carouselTransition,
  } = SPEED_CUSTOM_DEFAULTS;
  return (
    "${isCustom ? " +
    "'--dur-swup:' + (sc.swup ?: " +
    swup +
    ") + 'ms;' + " +
    "'--dur-entry:' + (sc.entry ?: " +
    entry +
    ") + 'ms;' + " +
    "'--dur-entry-step:' + (sc.entryStep ?: " +
    entryStep +
    ") + 'ms;' + " +
    "'--dur-entry-max:' + (sc.entryMax ?: " +
    entryMax +
    ") + 'ms;' + " +
    "'--content-delay:' + (sc.contentDelay ?: " +
    contentDelay +
    ") + 'ms;' + " +
    "'--dur-scroll:' + (sc.scroll ?: " +
    scroll +
    ") + 'ms;' + " +
    "'--dur-float:' + (sc.float ?: " +
    float +
    ") + 'ms;' + " +
    "'--dur-banner:' + (sc.banner ?: " +
    banner +
    ") + 'ms;' + " +
    "'--dur-banner-transition:' + (sc.carouselTransition ?: " +
    carouselTransition +
    ") + 'ms' " +
    ": ''}"
  );
}
