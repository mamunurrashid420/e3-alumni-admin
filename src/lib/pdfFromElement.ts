import html2pdf from 'html2pdf.js';
import type { ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { coverFrame } from '@/lib/framedPhoto';
import { clearSignatureBackgrounds } from '@/lib/signatureImage';

/**
 * A4 portrait at 96 dpi (210 x 297 mm = 793.7 x 1122.5 px), rounded down so the page never spills
 * onto a second sheet.
 */
export const A4_WIDTH_PX = 793;
export const A4_HEIGHT_PX = 1120;

/** A4 landscape at 96 dpi (297 x 210 mm), rounded down for the same reason. */
export const A4_LANDSCAPE_WIDTH_PX = 1122;
export const A4_LANDSCAPE_HEIGHT_PX = 792;

const waitForImages = (el: HTMLElement): Promise<unknown> =>
  Promise.all(
    Array.from(el.querySelectorAll('img')).map((img) =>
      img.complete
        ? Promise.resolve()
        : new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
            setTimeout(resolve, 5000);
          }),
    ),
  );

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

/** Bank card size in mm; drawn larger than A4 pages because its letters are small. */
const ID_CARD = { format: [85.6, 54] as [number, number], scale: 6 };

/**
 * Renders a React page off-screen and saves it as a one-page A4 PDF (portrait unless told otherwise), or as a PDF
 * with card-sized pages.
 *
 * The browser lays out the text, so Bangla and other complex scripts come out shaped correctly.
 * Images must be same-origin or data URLs, or html2canvas cannot draw them.
 */
export async function renderToPdf(
  element: ReactElement,
  rootId: string,
  filename: string,
  size: 'portrait' | 'landscape' | 'id-card' = 'portrait',
): Promise<void> {
  const isIdCard = size === 'id-card';
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-10000px';
  container.style.top = '0';
  container.style.width = `${size === 'landscape' ? A4_LANDSCAPE_WIDTH_PX : A4_WIDTH_PX}px`;
  document.body.appendChild(container);

  // html2canvas finds where letters stand with a 1px picture in this page. Tailwind makes pictures blocks, which puts
  // all text about 10px too low: too much on a small card. (The A4 pages were designed with it.)
  const measuring = document.createElement('style');
  measuring.textContent = 'img[src^="data:image/gif;base64,R0lGODlhAQABAIAAAAAA"] { display: inline !important; }';
  if (isIdCard) document.head.appendChild(measuring);

  let root: Root | null = null;
  try {
    root = createRoot(container);
    root.render(element);

    let page: HTMLElement | null = null;
    for (let i = 0; i < 60 && !page; i++) {
      await nextFrame();
      page = container.querySelector<HTMLElement>(`#${rootId}`);
    }
    if (!page) {
      throw new Error('The page could not be prepared for printing.');
    }

    await document.fonts.ready;
    await waitForImages(page);
    // Not left to the pictures' own load events, which may come after the page is drawn.
    page.querySelectorAll<HTMLImageElement>('img[data-framed]').forEach(coverFrame);
    await clearSignatureBackgrounds(page);

    await html2pdf()
      .set({
        margin: 0,
        filename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: isIdCard ? ID_CARD.scale : 2, useCORS: true, logging: false, backgroundColor: '#ffffff' },
        jsPDF: isIdCard
          ? { unit: 'mm', format: ID_CARD.format, orientation: 'landscape' }
          : { unit: 'mm', format: 'a4', orientation: size },
      })
      .from(page)
      .save();
  } finally {
    root?.unmount();
    container.remove();
    measuring.remove();
  }
}
