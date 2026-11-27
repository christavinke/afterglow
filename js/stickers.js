/**
 * AFTERGLOW — stickers.js   (THE BUILT-IN STICKER LIST)
 *
 * HOW TO ADD A STICKER
 *   1. Put the image in the ONE folder  assets/stickers/   (PNG with transparent
 *      background is best; .webp, .jpg and .svg also work). No sub-folders.
 *   2. Add one line to STICKERS below:   { file: 'my-sticker.png', name: 'My sticker' },
 *      `name` is optional; without it the file name is used ("my-sticker").
 *   3. Save and refresh. Nothing else needs to change.
 *
 * The website is static, so folders are NOT scanned automatically — this list is
 * the one place that says which files exist. A file that is listed but missing
 * is shown greyed out and cannot be placed (the rest keep working).
 */
export const STICKER_FOLDER = 'assets/stickers/';

export const STICKERS = [
  { file: 'sticker-01.png', name: 'sparkles' },
  { file: 'sticker-02.png', name: 'heart' },
  { file: 'cute-bear.png', name: 'cute bear' },
  { file: 'random-decoration.png', name: 'tape' },
  { file: 'polaroid.png', name: 'polaroid' },
  { file: 'flower.webp', name: 'flower' },
  { file: 'bucky.png', name: 'bucky' },
  { file: 'loki.png', name: 'loki' },
  { file: 'badge.png', name: 'badge' },
];
