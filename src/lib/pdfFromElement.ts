import html2pdf from 'html2pdf.js';
import type { ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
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

/**
 * Renders a React page off-screen and saves it as a one-page A4 PDF (portrait unless told otherwise).
 *
 * The browser lays out the text, so Bangla and other complex scripts come out shaped correctly.
 * Images must be same-origin or data URLs, or html2canvas cannot draw them.
 */
export async function renderToPdf(
  element: ReactElement,
  rootId: string,
  filename: string,
  orientation: 'portrait' | 'landscape' = 'portrait',
): Promise<void> {
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-10000px';
  container.style.top = '0';
  container.style.width = `${orientation === 'landscape' ? A4_LANDSCAPE_WIDTH_PX : A4_WIDTH_PX}px`;
  document.body.appendChild(container);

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
    await clearSignatureBackgrounds(page);

    await html2pdf()
      .set({
        margin: 0,
        filename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false, backgroundColor: '#ffffff' },
        jsPDF: { unit: 'mm', format: 'a4', orientation },
      })
      .from(page)
      .save();
  } finally {
    root?.unmount();
    container.remove();
  }
}
