const EXIF_NULL_GUARD = "photo.exif != null";

export interface ExifItem {
  key: string;
  label: string;
  value: string;
  condition: string;
}

export const exifItems: ExifItem[] = [
  {
    key: "datetime",
    label: "#{page.photos.exif.dateTimeOriginal}",
    value: "${#dates.format(photo.exif.dateTimeOriginal, 'yyyy-MM-dd HH:mm')}",
    condition: "photo.exif.dateTimeOriginal != null",
  },
  {
    key: "camera",
    label: "#{page.photos.exif.camera}",
    value:
      "${#strings.trim((photo.exif.make ?: '') + ' ' + (photo.exif.model ?: ''))}",
    condition:
      "(not #strings.isEmpty(photo.exif.make) or not #strings.isEmpty(photo.exif.model))",
  },
  {
    key: "lens",
    label: "#{page.photos.exif.lens}",
    value: "${photo.exif.lensModel}",
    condition: "not #strings.isEmpty(photo.exif.lensModel)",
  },
  {
    key: "aperture",
    label: "#{page.photos.exif.aperture}",
    value: "|f/${photo.exif.fNumber}|",
    condition: "photo.exif.fNumber != null",
  },
  {
    key: "shutter",
    label: "#{page.photos.exif.shutter}",
    value: "${photo.exif.exposureTime}",
    condition: "not #strings.isEmpty(photo.exif.exposureTime)",
  },
  {
    key: "iso",
    label: "#{page.photos.exif.iso}",
    value: "|ISO ${photo.exif.iso}|",
    condition: "photo.exif.iso != null",
  },
  {
    key: "focal",
    label: "#{page.photos.exif.focalLength}",
    value: "|${photo.exif.focalLength} mm|",
    condition: "photo.exif.focalLength != null",
  },
  {
    key: "focal35",
    label: "#{page.photos.exif.focalLength35mm}",
    value: "|${photo.exif.focalLengthIn35mm} mm|",
    condition: "photo.exif.focalLengthIn35mm != null",
  },
  {
    key: "dimensions",
    label: "#{page.photos.exif.dimensions}",
    value: "|${photo.exif.imageWidth} x ${photo.exif.imageHeight}|",
    condition:
      "(photo.exif.imageWidth != null and photo.exif.imageHeight != null)",
  },
  {
    key: "software",
    label: "#{page.photos.exif.software}",
    value: "${photo.exif.software}",
    condition: "not #strings.isEmpty(photo.exif.software)",
  },
];

export const exifItemExpr = (item: ExifItem): string =>
  `\${${EXIF_NULL_GUARD} and ${item.condition}}`;

export const exifHasDataExpr = `\${${EXIF_NULL_GUARD} and (${exifItems
  .map((item) => item.condition)
  .join(" or ")})}`;
