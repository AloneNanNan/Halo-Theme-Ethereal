export const CROP_RATIO_TOLERANCE = 0.02;

export type ThumbCropDirection = "tall" | "wide";

export function getThumbCropDirection(
  img: HTMLImageElement,
): ThumbCropDirection | null {
  const naturalWidth = img.naturalWidth;
  const naturalHeight = img.naturalHeight;
  const boxWidth = img.clientWidth;
  const boxHeight = img.clientHeight;
  if (!naturalWidth || !naturalHeight || !boxWidth || !boxHeight) {
    return null;
  }

  const boxRatio = boxWidth / boxHeight;
  const imageRatio = naturalWidth / naturalHeight;
  if (Math.abs(boxRatio - imageRatio) <= CROP_RATIO_TOLERANCE) {
    return null;
  }
  return boxRatio > imageRatio ? "tall" : "wide";
}

export function isThumbCropped(img: HTMLImageElement): boolean {
  return getThumbCropDirection(img) !== null;
}
