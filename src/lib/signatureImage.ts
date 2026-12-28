// alumni-admin and alumni-frontend each keep a copy of this file: change both together.

/** Paper darker than this is taken to be a dark picture, not a signature on paper. */
const MIN_PAPER = 128;
/** Marks fainter than this share of full ink are paper texture or JPG noise. */
const NOISE = 0.12;
/** Signatures print about 200px wide, so larger pictures are reduced first. */
const MAX_WIDTH = 900;

/** Most of a signature picture is paper, so the middle value of a channel is the paper's. */
function median(data: Uint8ClampedArray, channel: number): number {
  const counts = new Array<number>(256).fill(0);
  for (let i = channel; i < data.length; i += 4) counts[data[i]]++;
  const half = data.length / 8;
  let seen = 0;
  for (let value = 0; value < 256; value++) {
    seen += counts[value];
    if (seen >= half) return value;
  }
  return 255;
}

/** Makes the paper behind a signature transparent, in place; `data` is opaque RGBA pixels. */
export function clearPaper(data: Uint8ClampedArray): void {
  const paper = [median(data, 0), median(data, 1), median(data, 2)];
  if (Math.min(...paper) < MIN_PAPER) return;

  for (let i = 0; i < data.length; i += 4) {
    const rgb = paper.map((p, c) => Math.min(1, data[i + c] / p));
    const ink = 1 - Math.min(...rgb);
    const alpha = Math.max(0, (ink - NOISE) / (1 - NOISE));
    for (let c = 0; c < 3; c++) {
      // The ink's own colour, with the paper showing through it taken out.
      data[i + c] = ink > 0 ? (255 * (rgb[c] - (1 - ink))) / ink : 255;
    }
    data[i + 3] = Math.round(alpha * 255);
  }
}

/** Replaces the page's signature images (marked `data-signature`) with copies that have no paper background. */
export async function clearSignatureBackgrounds(page: HTMLElement): Promise<void> {
  const images = Array.from(page.querySelectorAll<HTMLImageElement>('img[data-signature]'));
  await Promise.all(
    images.map(async (img) => {
      if (!img.naturalWidth) return;
      try {
        const scale = Math.min(1, MAX_WIDTH / img.naturalWidth);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const context = canvas.getContext('2d');
        if (!context) return;
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(img, 0, 0, canvas.width, canvas.height);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
        clearPaper(pixels.data);
        context.putImageData(pixels, 0, 0);
        img.src = canvas.toDataURL('image/png');
        await img.decode();
      } catch (error) {
        // The form is still valid with the signature's own background.
        console.error('Could not clear a signature background:', error);
      }
    }),
  );
}
