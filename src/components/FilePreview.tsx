import { useState } from 'react';
import { ExternalLink, FileText } from 'lucide-react';
import { isPdfUrl } from '@/lib/fileUrl';
import { cn } from '@/lib/utils';

interface FilePreviewProps {
  /** Public URL of the uploaded file. */
  src: string;
  alt: string;
  /** Classes for the thumbnail image. */
  className?: string;
}

/**
 * Shows an uploaded file: images as a preview that opens in a new tab on click, PDFs as a link
 * (an <img> cannot draw a PDF). Images also get an "Open in new tab" link.
 */
export function FilePreview({ src, alt, className }: FilePreviewProps) {
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null);

  if (isPdfUrl(src)) {
    return (
      <a
        href={src}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-3 text-sm text-primary hover:bg-muted"
      >
        <FileText className="h-5 w-5" />
        Open PDF
        <ExternalLink className="h-4 w-4" />
      </a>
    );
  }

  return (
    <div className="space-y-1">
      {brokenSrc === src ? (
        <div className="flex h-24 w-48 items-center justify-center rounded-lg border border-dashed border-border bg-muted px-3 text-center text-xs text-muted-foreground">
          Image could not be loaded
        </div>
      ) : (
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          title="Open in new tab"
          className="block w-fit"
        >
          <img
            src={src}
            alt={alt}
            className={cn('h-auto rounded-lg border border-border', className)}
            onError={() => setBrokenSrc(src)}
          />
        </a>
      )}
      <a
        href={src}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
      >
        Open in new tab
        <ExternalLink className="h-3 w-3" />
      </a>
    </div>
  );
}
