import { useState, type ReactNode } from 'react';
import { isImageUrl } from '@/lib/fileUrl';

interface FileThumbnailProps {
  /** Public URL of the uploaded file. */
  src: string;
  alt: string;
  /** Link shown instead when the file is not an image or cannot be loaded. */
  children: ReactNode;
}

/** Small image preview for table cells; clicking it opens the file in a new tab. */
export function FileThumbnail({ src, alt, children }: FileThumbnailProps) {
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null);

  if (!isImageUrl(src) || brokenSrc === src) {
    return <>{children}</>;
  }

  return (
    <a
      href={src}
      target="_blank"
      rel="noopener noreferrer"
      title="Open in new tab"
      className="inline-block align-middle"
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className="h-10 w-10 max-w-none rounded border border-border object-cover"
        onError={() => setBrokenSrc(src)}
      />
    </a>
  );
}
