import type { CSSProperties, ReactNode } from 'react';
import { coverFrame } from '@/lib/framedPhoto';

/** A bulleted line; drawn by hand because html2canvas misplaces list markers. */
export function Bullet({ children }: { children: ReactNode }) {
  return (
    <div style={{ display: 'flex', gap: 10, marginBottom: 4, paddingLeft: 14 }}>
      <span style={{ flexShrink: 0 }}>&bull;</span>
      <span>{children}</span>
    </div>
  );
}

/** A value printed on a form line; an empty value prints as a blank line to fill in by hand. */
export function Fill({ value, minWidth = 160, style }: { value: ReactNode; minWidth?: number; style?: CSSProperties }) {
  const empty = value === null || value === undefined || value === '';
  if (!empty) {
    // Plain inline text so long values wrap and justify like the words around them.
    return <span style={style}>{value}</span>;
  }
  return (
    <span
      style={{
        display: 'inline-block',
        minWidth,
        borderBottom: '1px solid #000',
        lineHeight: 1.3,
        ...style,
      }}
    >
      {' '}
    </span>
  );
}

/**
 * A person's photo filling a frame. Placed by hand because html2canvas stretches `object-fit` pictures and draws
 * background pictures blurred.
 */
export function FramedPhoto({ src, width, height, border }: { src: string | null; width: number; height: number; border: string }) {
  return (
    <div style={{ position: 'relative', width, height, boxSizing: 'border-box', flexShrink: 0, overflow: 'hidden', border, background: '#F3F4F6' }}>
      {src ? (
        <img
          data-framed
          onLoad={(e) => coverFrame(e.currentTarget)}
          src={src}
          alt=""
          style={{ display: 'block', position: 'absolute', maxWidth: 'none' }}
        />
      ) : null}
    </div>
  );
}

/** The association's logo, large and faint, behind the page content. */
export function LogoWatermark({ src }: { src: string }) {
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        // A little above the middle, behind the main text rather than the signatures.
        paddingBottom: 100,
        pointerEvents: 'none',
        zIndex: 0,
      }}
    >
      {/* Rounded to hide the grey corners of the square logo file. */}
      <img src={src} alt="" style={{ display: 'block', width: 540, height: 549, borderRadius: '50%', opacity: 0.12 }} />
    </div>
  );
}

/**
 * One signature block: space and line for a pen signature (or a printed signature image), then title,
 * the signer's name when known, and organisation.
 */
export function SignatureBlock({
  title,
  organisation,
  name,
  signature,
}: {
  title: string;
  organisation: string;
  name?: string | null;
  signature?: string | null;
}) {
  return (
    <div style={{ flex: 1, textAlign: 'center', padding: '0 8px' }}>
      <div style={{ height: 44, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
        {signature ? <img data-signature src={signature} alt="" style={{ maxHeight: 42, maxWidth: '80%', objectFit: 'contain' }} /> : null}
      </div>
      <div style={{ borderTop: '1px solid #000', margin: '0 18px 4px' }} />
      <div style={{ fontWeight: 700 }}>{title}</div>
      {name ? <div style={{ fontSize: 13 }}>{name}</div> : null}
      <div style={{ fontSize: 12.5 }}>{organisation}</div>
    </div>
  );
}
