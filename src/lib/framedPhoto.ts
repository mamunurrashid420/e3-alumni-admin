// alumni-admin and alumni-frontend each keep a copy of this file: change both together.

/** Sizes a picture so it fills its frame without being stretched, with the extra cut off evenly. */
export function coverFrame(img: HTMLImageElement): void {
  const frame = img.parentElement;
  if (!frame || !img.naturalWidth) return;
  const scale = Math.max(frame.clientWidth / img.naturalWidth, frame.clientHeight / img.naturalHeight);
  const [width, height] = [img.naturalWidth * scale, img.naturalHeight * scale];
  Object.assign(img.style, {
    width: `${width}px`,
    height: `${height}px`,
    left: `${(frame.clientWidth - width) / 2}px`,
    top: `${(frame.clientHeight - height) / 2}px`,
  });
}
