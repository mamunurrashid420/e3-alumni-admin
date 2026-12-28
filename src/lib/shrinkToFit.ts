// alumni-admin and alumni-frontend each keep a copy of this file: change both together.

/** Smallest size the content may shrink to so that it stays on one page. */
const MIN_SCALE = 0.7;

/**
 * Shrinks a printed page's content until it fits the page: phones without the design's fonts use wider ones,
 * and names or addresses can be long. The content must fill its parent and have `transformOrigin: '0 0'`.
 */
export function shrinkToFit(content: HTMLElement | null): void {
  if (!content) return;
  for (let scale = 1; scale >= MIN_SCALE; scale -= 0.02) {
    content.style.width = content.style.height = `${100 / scale}%`;
    content.style.transform = scale < 1 ? `scale(${scale})` : '';
    if (content.scrollHeight <= content.clientHeight) return;
  }
}
