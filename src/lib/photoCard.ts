// alumni-admin and alumni-frontend each keep a copy of this file: change both together.

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** How someone placed their photo on the card. */
export interface Placement {
  /** 1 fills the photo's place exactly; larger zooms in. */
  zoom: number;
  /** Photo moved from the middle of its place, in card pixels. */
  dx: number;
  dy: number;
  /** Only when the photo lies on top of the design: cut it to a circle. */
  round: boolean;
}

export const START: Placement = { zoom: 1, dx: 0, dy: 0, round: false };

/** Zoom range: a photo behind a window must keep covering it, one on top of the design may also shrink. */
export const zoomRange = (hasWindow: boolean) => ({ min: hasWindow ? 1 : 0.3, max: hasWindow ? 4 : 2.2 });

/** A see-through area smaller than this share of the design is decoration, not a place for a photo. */
const MIN_WINDOW_SHARE = 0.02;

/**
 * The see-through window in a design, or null when it has none. `data` is RGBA pixels. A window inside the
 * picture wins over a see-through area touching the edge, which is usually just empty margin.
 */
export function findWindow(data: Uint8ClampedArray, width: number, height: number): Box | null {
  const seen = new Uint8Array(width * height);
  const stack: number[] = [];
  let best: { box: Box; size: number; inside: boolean } | null = null;

  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || data[start * 4 + 3] > 127) continue;
    let size = 0;
    let [left, top, right, bottom] = [width, height, 0, 0];
    seen[start] = 1;
    stack.push(start);
    while (stack.length > 0) {
      const i = stack.pop() as number;
      const x = i % width;
      const y = (i - x) / width;
      size++;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      const next = [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width];
      for (const n of next) {
        if (n >= 0 && n < seen.length && !seen[n] && data[n * 4 + 3] <= 127) {
          seen[n] = 1;
          stack.push(n);
        }
      }
    }
    if (size < seen.length * MIN_WINDOW_SHARE) continue;
    const inside = left > 0 && top > 0 && right < width - 1 && bottom < height - 1;
    if (!best || (inside && !best.inside) || (inside === best.inside && size > best.size)) {
      best = { box: { x: left, y: top, width: right - left + 1, height: bottom - top + 1 }, size, inside };
    }
  }
  return best?.box ?? null;
}

/** Where a photo goes on a design without a window: a square in the middle, moved and sized by the person. */
function freeBox(card: { width: number; height: number }, place: Placement): Box {
  const side = Math.min(card.width, card.height) * 0.45 * place.zoom;
  return { x: card.width / 2 - side / 2 + place.dx, y: card.height / 2 - side / 2 + place.dy, width: side, height: side };
}

/** Size and position of the whole photo so that it covers its place; the parts outside are cut off. */
function cover(photo: { width: number; height: number }, box: Box, zoom: number): Box {
  const scale = Math.max(box.width / photo.width, box.height / photo.height) * zoom;
  const width = photo.width * scale;
  const height = photo.height * scale;
  return { x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, width, height };
}

/** Keep the photo covering its window, or its middle on the card when it lies on top. */
export function clampPlacement(
  place: Placement,
  photo: { width: number; height: number },
  card: { width: number; height: number },
  window: Box | null,
): Placement {
  const { min, max } = zoomRange(window !== null);
  const zoom = Math.max(min, Math.min(max, place.zoom));
  const limit = window
    ? (() => {
        const drawn = cover(photo, window, zoom);
        return { x: (drawn.width - window.width) / 2, y: (drawn.height - window.height) / 2 };
      })()
    : { x: card.width / 2, y: card.height / 2 };
  const clamp = (value: number, most: number) => Math.max(-most, Math.min(most, value)) || 0;
  return { ...place, zoom, dx: clamp(place.dx, limit.x), dy: clamp(place.dy, limit.y) };
}

/** Draws the finished card. The canvas must already have the card's size. */
export function drawPhotoCard(
  context: CanvasRenderingContext2D,
  design: CanvasImageSource,
  photo: (CanvasImageSource & { width: number; height: number }) | null,
  window: Box | null,
  place: Placement,
): void {
  const card = { width: context.canvas.width, height: context.canvas.height };
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, card.width, card.height);
  if (!window) context.drawImage(design, 0, 0, card.width, card.height);

  if (photo) {
    const box = window ?? freeBox(card, place);
    const drawn = cover(photo, box, window ? place.zoom : 1);
    const [dx, dy] = window ? [place.dx, place.dy] : [0, 0];
    context.save();
    context.beginPath();
    if (!window && place.round) context.arc(box.x + box.width / 2, box.y + box.height / 2, box.width / 2, 0, Math.PI * 2);
    // One pixel wider than the window, so no white line shows around the photo.
    else if (window) context.rect(box.x - 1, box.y - 1, box.width + 2, box.height + 2);
    else context.rect(box.x, box.y, box.width, box.height);
    context.clip();
    context.drawImage(photo, drawn.x + dx, drawn.y + dy, drawn.width, drawn.height);
    context.restore();
  }

  if (window) context.drawImage(design, 0, 0, card.width, card.height);
}
