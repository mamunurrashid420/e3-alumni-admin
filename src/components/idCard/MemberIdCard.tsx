// alumni-admin and alumni-frontend each keep a copy of this file (only the logo's path differs): change both together.
import type { CSSProperties, ReactNode } from 'react';
import qrcode from 'qrcode-generator';
import logo from '@/assets/logo.jpg';
import { FramedPhoto } from '@/components/print/PrintBits';
import type { MemberIdCardData } from '@/types/api';

export const MEMBER_ID_CARD_ROOT_ID = 'member-id-card';

/** Bank card size: 85.6 x 54 mm, which is 204 px high. The PDF is cut into pages at that height. */
const WIDTH = '85.6mm';
const HEIGHT = 204;

const NAVY = '#021E40';
const TYPES = { GENERAL: 'General', LIFETIME: 'Lifetime', ASSOCIATE: 'Associate' };

// Everything is styled inline: stylesheets are not there when the PDF is drawn.
const side: CSSProperties = {
  width: WIDTH,
  height: HEIGHT,
  boxSizing: 'border-box',
  position: 'relative',
  overflow: 'hidden',
  background: '#ffffff',
  color: '#111827',
  fontFamily: 'Arial, Helvetica, sans-serif',
  lineHeight: 1.25,
  textAlign: 'left',
};

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', fontSize: 10.5, marginTop: 4 }}>
      <span style={{ width: 72, flexShrink: 0, color: '#4B5563' }}>{label}</span>
      <span style={{ fontWeight: 700 }}>{children}</span>
    </div>
  );
}

export function MemberIdCardFront({ card }: { card: MemberIdCardData }) {
  return (
    <div style={side}>
      <div style={{ display: 'flex', alignItems: 'center', height: 46, boxSizing: 'border-box', padding: '0 12px', background: NAVY, color: '#ffffff' }}>
        <img src={logo} alt="" style={{ display: 'block', width: 34, height: 34, borderRadius: '50%', flexShrink: 0 }} />
        <div style={{ marginLeft: 9 }}>
          <div style={{ fontSize: 11.5, fontWeight: 700 }}>JAHAPUR SECONDARY SCHOOL</div>
          <div style={{ fontSize: 9 }}>ALUMNI ASSOCIATION (JSSAA)</div>
        </div>
      </div>
      <div style={{ display: 'flex', padding: '15px 12px 0' }}>
        <FramedPhoto src={card.photo} width={90} height={112} border={`1px solid ${NAVY}`} />
        <div style={{ marginLeft: 12, flex: 1, minWidth: 0 }}>
          {/* Long names get smaller letters, so at most two lines are used. */}
          <div style={{ fontSize: card.name.length > 40 ? 10 : card.name.length > 22 ? 12 : 15, fontWeight: 700, color: NAVY, overflowWrap: 'anywhere' }}>
            {card.name}
          </div>
          <div style={{ marginTop: 5 }}>
            <Detail label="Member ID">{card.member_id}</Detail>
            <Detail label="Membership">{card.membership_type ? TYPES[card.membership_type] : '—'}</Detail>
            {card.batch_year ? <Detail label="Batch">{card.batch_year}</Detail> : null}
            {card.blood_group ? <Detail label="Blood group">{card.blood_group}</Detail> : null}
          </div>
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 18,
          lineHeight: '18px',
          background: '#3B60C9',
          color: '#ffffff',
          textAlign: 'center',
          fontSize: 8.5,
          fontWeight: 700,
          letterSpacing: 1,
        }}
      >
        MEMBER IDENTITY CARD
      </div>
    </div>
  );
}

/** The link as a QR picture, with the white border scanners need. */
function qrPicture(text: string): string {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  return qr.createDataURL(10, 20);
}

export function MemberIdCardBack({ card }: { card: MemberIdCardData }) {
  return (
    <div style={{ ...side, padding: '10px 12px 0' }}>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <img
          src={qrPicture(card.verify_url)}
          alt="QR code that checks this membership"
          style={{ display: 'block', width: 116, height: 116, flexShrink: 0, imageRendering: 'pixelated' }}
        />
        <div style={{ marginLeft: 8, flex: 1, textAlign: 'center' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: NAVY }}>Scan to check this membership</div>
          <div style={{ height: 30, marginTop: 8, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
            {card.president.signature ? (
              <img data-signature src={card.president.signature} alt="" style={{ display: 'block', maxWidth: 110, maxHeight: 30 }} />
            ) : null}
          </div>
          <div style={{ borderTop: '1px solid #111827', margin: '2px 24px 2px' }} />
          {card.president.name ? <div style={{ fontSize: 9, fontWeight: 700 }}>{card.president.name}</div> : null}
          <div style={{ fontSize: 8.5 }}>President, JSSAA</div>
        </div>
      </div>
      <div style={{ marginTop: 8, paddingTop: 9, borderTop: '1px solid #D1D5DB', fontSize: 8.5, textAlign: 'center' }}>
        <div style={{ fontWeight: 700 }}>This card belongs to JSSAA. If found, please return it to:</div>
        <div style={{ marginTop: 3 }}>Jahapur Secondary School Campus, Jahapur, Babuganj, Barishal</div>
        <div>01686787972, 01832133397, 01707431497 · www.jssalumni.org</div>
      </div>
    </div>
  );
}

/** Both sides, one above the other, as the PDF cuts them into two pages. */
export function MemberIdCard({ card }: { card: MemberIdCardData }) {
  return (
    <div id={MEMBER_ID_CARD_ROOT_ID} style={{ width: WIDTH, height: HEIGHT * 2 - 1, overflow: 'hidden', background: '#ffffff' }}>
      <MemberIdCardFront card={card} />
      <MemberIdCardBack card={card} />
    </div>
  );
}
