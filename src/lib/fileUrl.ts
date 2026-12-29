/** The URL without its query string and hash. */
function pathOf(url: string): string {
  return url.split(/[?#]/)[0];
}

/** True when the URL points at a PDF. */
export function isPdfUrl(url: string): boolean {
  return /\.pdf$/i.test(pathOf(url));
}

/** True when the URL points at an image a browser can show. */
export function isImageUrl(url: string): boolean {
  return /\.(jpe?g|png|gif|webp)$/i.test(pathOf(url));
}
