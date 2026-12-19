export function postListContainerThWith(): string {
  return (
    "postList=${theme.config?.layout?.postList}, " +
    "defaultMode=${postList?.defaultMode ?: 'list'}, " +
    "coverPosition=${postList?.list?.coverPosition ?: 'right'}, " +
    "coverRatio=${postList?.list?.coverRatio ?: 'fill'}, " +
    "descLines=${postList?.descriptionLines ?: 2}, " +
    "masonry=${postList?.grid?.masonry == true}, " +
    "coverFullWidth=${postList?.grid?.coverFullWidth == true}, " +
    "coverAutoHeight=${postList?.grid?.coverAutoHeight != false}, " +
    "gridClass=${defaultMode == 'grid' ? ' post-grid-mode' : ' post-list-mode'}, " +
    "coverExtra=${defaultMode != 'grid' and coverPosition == 'left' ? ' cover-left' : ''}, " +
    "coverRatioExtra=${coverRatio == 'fixed16x9' ? ' cover-fixed' : ''}, " +
    "gridExtra=${defaultMode == 'grid' and coverFullWidth ? ' grid-cover-full' : ' grid-cover-inset'}, " +
    "gridFill=${defaultMode == 'grid' and !masonry and coverAutoHeight ? ' grid-cover-fill' : ''}"
  );
}

export function postListContainerClass(): string {
  return (
    "' '" +
    " + ${gridClass}" +
    " + ${coverExtra}" +
    " + ${coverRatioExtra}" +
    " + ${gridExtra}" +
    " + ${gridFill}"
  );
}

export function postListDataAttrs(): string {
  return "data-masonry=${masonry ? 'true' : 'false'}";
}

export function postListContainerStyle(): string {
  return "|--post-card-min-width: 320px; --post-desc-lines: ${descLines};|";
}
