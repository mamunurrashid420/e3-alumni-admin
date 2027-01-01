// alumni-admin and alumni-frontend each keep a copy of this file: change both together.
import { useEffect, useRef, useState } from 'react';
import { Download, ImagePlus, RotateCcw, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  START,
  clampPlacement,
  drawPhotoCard,
  findWindow,
  zoomRange,
  type Box,
  type Placement,
} from '@/lib/photoCard';

/** Finished cards are at most this many pixels on the longest side, which phones can handle. */
const MAX_SIDE = 2000;
/** The design is searched for its window at this size, which is quick and exact enough. */
const SCAN_SIDE = 400;

interface PhotoCardEditorProps {
  design: Blob;
  /** Photo already on the card when it opens. */
  photo: Blob | null;
  /** File name of the download, without the ending. */
  filename: string;
}

interface Card {
  image: ImageBitmap;
  width: number;
  height: number;
  window: Box | null;
}

function pixels(image: ImageBitmap, width: number, height: number): Uint8ClampedArray {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return new Uint8ClampedArray(width * height * 4).fill(255);
  context.drawImage(image, 0, 0, width, height);
  return context.getImageData(0, 0, width, height).data;
}

async function readCard(design: Blob): Promise<Card> {
  const image = await createImageBitmap(design);
  const longest = Math.max(image.width, image.height);
  const scale = Math.min(1, MAX_SIDE / longest);
  const width = Math.round(image.width * scale);
  const height = Math.round(image.height * scale);
  const scan = Math.min(1, SCAN_SIDE / longest);
  const scanWidth = Math.max(1, Math.round(image.width * scan));
  const scanHeight = Math.max(1, Math.round(image.height * scan));
  const found = findWindow(pixels(image, scanWidth, scanHeight), scanWidth, scanHeight);
  const [sx, sy] = [width / scanWidth, height / scanHeight];
  // One searched pixel wider on every side: the window's true edge can lie inside a pixel that looked solid, and
  // the photo must reach under it or a white line shows.
  const window = found && {
    x: (found.x - 1) * sx,
    y: (found.y - 1) * sy,
    width: (found.width + 2) * sx,
    height: (found.height + 2) * sy,
  };
  return { image, width, height, window };
}

/**
 * Puts a photo on the event's photo card. The person drags the photo, zooms, or picks another one, then
 * downloads or shares the picture. Everything happens in the browser: no photo is sent anywhere.
 */
export function PhotoCardEditor({ design, photo, filename }: PhotoCardEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ x: number; y: number; start: Placement } | null>(null);
  const [card, setCard] = useState<Card | null>(null);
  const [picture, setPicture] = useState<ImageBitmap | null>(null);
  const [place, setPlace] = useState<Placement>(START);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([readCard(design), photo ? createImageBitmap(photo).catch(() => null) : null])
      .then(([nextCard, nextPicture]) => {
        if (cancelled) return;
        setCard(nextCard);
        setPicture(nextPicture);
        setPlace(START);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [design, photo]);

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (card && context) drawPhotoCard(context, card.image, picture, card.window, place);
  }, [card, picture, place]);

  if (failed) return <p className="py-6 text-center text-sm">The photo card could not be opened. Please try again.</p>;
  if (!card) return <p className="py-6 text-center text-sm">Loading the photo card...</p>;

  const move = (next: Placement) => picture && setPlace(clampPlacement(next, picture, card, card.window));
  const range = zoomRange(card.window !== null);

  const choosePhoto = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      setPicture(await createImageBitmap(file));
      setPlace((prev) => ({ ...START, round: prev.round }));
    } catch {
      toast.error('This photo could not be opened. Choose a JPG or PNG.');
    }
  };

  const finish = async (deliver: (file: File) => Promise<void> | void) => {
    setBusy(true);
    try {
      const blob = await new Promise<Blob | null>((resolve) => {
        if (canvasRef.current) canvasRef.current.toBlob(resolve, 'image/jpeg', 0.93);
        else resolve(null);
      });
      if (!blob) throw new Error('empty');
      await deliver(new File([blob], `${filename}.jpg`, { type: 'image/jpeg' }));
    } catch (err) {
      // Closing the phone's share menu is not a problem.
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        toast.error('The picture could not be saved. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  const download = (file: File) => {
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  const canShare =
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [new File([''], 'card.jpg', { type: 'image/jpeg' })] });

  return (
    <div className="space-y-4">
      <canvas
        ref={canvasRef}
        width={card.width}
        height={card.height}
        tabIndex={0}
        role="img"
        aria-label="Your photo card. Drag, or use the arrow keys, to move the photo."
        className={`mx-auto block h-auto max-h-[75vh] max-w-full rounded-lg border border-[#D9DEE8] ${picture ? 'cursor-move touch-none' : ''}`}
        onPointerDown={(e) => {
          if (!picture) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          dragRef.current = { x: e.clientX, y: e.clientY, start: place };
        }}
        onPointerMove={(e) => {
          const drag = dragRef.current;
          if (!drag) return;
          const ratio = card.width / e.currentTarget.getBoundingClientRect().width;
          move({
            ...place,
            dx: drag.start.dx + (e.clientX - drag.x) * ratio,
            dy: drag.start.dy + (e.clientY - drag.y) * ratio,
          });
        }}
        onPointerUp={() => (dragRef.current = null)}
        onPointerCancel={() => (dragRef.current = null)}
        onKeyDown={(e) => {
          const step = card.width / 100;
          const [dx, dy] =
            { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key] ?? [0, 0];
          if (!dx && !dy) return;
          e.preventDefault();
          move({ ...place, dx: place.dx + dx, dy: place.dy + dy });
        }}
      />

      {picture ? (
        <>
          <p className="text-center text-sm">Drag the photo to move it.</p>
          <label className="flex items-center gap-3 text-sm font-medium">
            <span className="shrink-0">{card.window ? 'Zoom' : 'Size'}</span>
            <input
              type="range"
              min={range.min}
              max={range.max}
              step={0.01}
              value={place.zoom}
              onChange={(e) => move({ ...place, zoom: Number(e.target.value) })}
              className="h-10 w-full accent-primary"
            />
          </label>
          {!card.window && (
            <label className="flex w-fit items-center gap-2.5 text-sm font-medium">
              <input
                type="checkbox"
                checked={place.round}
                onChange={(e) => setPlace({ ...place, round: e.target.checked })}
                className="h-4 w-4 accent-primary"
              />
              Round photo
            </label>
          )}
        </>
      ) : (
        <p className="text-center text-sm">Add your photo to finish the card.</p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" className="min-h-10 flex-1">
          <label className="cursor-pointer focus-within:ring-2 focus-within:ring-ring">
            <ImagePlus className="mr-1 h-4 w-4" />
            {picture ? 'Use another photo' : 'Add your photo'}
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => choosePhoto(e.target)} />
          </label>
        </Button>
        {picture && (
          <Button type="button" variant="outline" className="min-h-10 flex-1" onClick={() => setPlace(START)}>
            <RotateCcw className="mr-1 h-4 w-4" />
            Start over
          </Button>
        )}
      </div>
      {picture && (
        <div className="flex flex-wrap gap-2">
          <Button type="button" className="min-h-11 flex-1" disabled={busy} onClick={() => finish(download)}>
            <Download className="mr-1 h-4 w-4" />
            Download photo card
          </Button>
          {canShare && (
            <Button
              type="button"
              variant="outline"
              className="min-h-11 flex-1"
              disabled={busy}
              onClick={() => finish((file) => navigator.share({ files: [file] }))}
            >
              <Share2 className="mr-1 h-4 w-4" />
              Share
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
