import type { CSSProperties, ReactNode } from 'react';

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
        // A little above the middle, so the white box around a signature near the foot does not cut into it.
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
        {signature ? <img src={signature} alt="" style={{ maxHeight: 42, maxWidth: '80%', objectFit: 'contain' }} /> : null}
      </div>
      <div style={{ borderTop: '1px solid #000', margin: '0 18px 4px' }} />
      <div style={{ fontWeight: 700 }}>{title}</div>
      {name ? <div style={{ fontSize: 13 }}>{name}</div> : null}
      <div style={{ fontSize: 12.5 }}>{organisation}</div>
    </div>
  );
}
