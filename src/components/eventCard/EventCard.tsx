import { useLayoutEffect, useRef } from 'react';
import logo from '@/assets/logo.jpg';
import { Bullet, Fill, LogoWatermark, SignatureBlock } from '@/components/print/PrintBits';
import { formatEventCardDate, formatRegistrationNo } from '@/lib/eventCard';
import { A4_HEIGHT_PX, A4_WIDTH_PX } from '@/lib/pdfFromElement';
import { shrinkToFit } from '@/lib/shrinkToFit';
import type { EventCardData } from '@/types/api';

export const EVENT_CARD_ROOT_ID = 'event-card';

const BLUE = '#1F5FAD';
const GENDER_LABELS: Record<string, string> = { MALE: 'Male', FEMALE: 'Female', OTHER: 'Other' };

function Detail({ label, value, minWidth }: { label: string; value: string | null | undefined; minWidth?: number }) {
  return (
    <Bullet>
      <strong>{label}:</strong> <Fill value={value} minWidth={minWidth} />
    </Bullet>
  );
}

/**
 * Event card for one registration, laid out after the client's design (A4 portrait).
 * alumni-admin and alumni-frontend each keep a copy of this file: change both together.
 */
export function EventCard({ card }: { card: EventCardData }) {
  const contentRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => shrinkToFit(contentRef.current), [card]);

  const { signatories } = card;
  const gender = card.gender ? (GENDER_LABELS[card.gender] ?? card.gender) : null;

  return (
    <div
      id={EVENT_CARD_ROOT_ID}
      style={{
        position: 'relative',
        width: A4_WIDTH_PX,
        height: A4_HEIGHT_PX,
        padding: '40px 56px 32px',
        boxSizing: 'border-box',
        overflow: 'hidden',
        background: '#ffffff',
        color: '#000000',
        fontFamily: '"Times New Roman", Times, "Nirmala UI", "Noto Sans Bengali", serif',
        fontSize: 15,
        lineHeight: 1.4,
      }}
    >
      <LogoWatermark src={logo} />
      <div
        ref={contentRef}
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          height: '100%',
          transformOrigin: '0 0',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
          <img src={logo} alt="" style={{ width: 96, height: 96, objectFit: 'contain', flexShrink: 0 }} />
          <div style={{ flex: 1, textAlign: 'center', color: BLUE, fontWeight: 700, paddingTop: 4 }}>
            <div style={{ fontSize: 18 }}>JAHAPUR SECONDARY SCHOOL ALUMNI ASSOCIATION(JSSAA)</div>
            <div style={{ fontSize: 16, marginTop: 14 }}>EVENT CARD</div>
            <div style={{ fontSize: 16, marginTop: 12 }}>{card.event.heading}</div>
          </div>
          {card.photo ? (
            // A background, not an <img>: html2canvas ignores object-fit and would stretch the photo.
            <div
              style={{
                width: 108,
                height: 128,
                boxSizing: 'border-box',
                flexShrink: 0,
                border: '1px solid #000',
                backgroundColor: '#fff',
                backgroundImage: `url("${card.photo}")`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
              }}
            />
          ) : (
            <div style={{ width: 108, flexShrink: 0 }} />
          )}
        </div>

        <div style={{ marginTop: 34, fontSize: 13.5 }}>
          <strong>VENUE</strong>: <Fill value={card.event.location} minWidth={420} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 36, fontWeight: 700 }}>
          <span>EVENT REGISTRATION NO: {formatRegistrationNo(card.registration_id)}</span>
          <span style={{ minWidth: 220 }}>DATE: {formatEventCardDate(card.registered_at)}</span>
        </div>

        {/* Participant details */}
        <div style={{ textAlign: 'center', fontWeight: 700, fontSize: 19, marginTop: 30 }}>PARTICIPANT DETAILS</div>
        <div style={{ marginTop: 12, fontSize: 15.5 }}>
          <Detail label="Participant Name" value={card.name} minWidth={480} />
          <Detail label="Membership No" value={card.member_id ?? card.participant_type} />
          <Detail label="SSC BATCH" value={card.ssc_jsc} minWidth={480} />
          <Detail label="Father's Name" value={card.father_name} minWidth={480} />
          <Detail label="Gender" value={gender} minWidth={200} />
        </div>

        {/* Authorization */}
        <div style={{ textAlign: 'center', fontWeight: 700, fontSize: 19, marginTop: 40 }}>OFFICIAL AUTHORIZATION</div>
        <div style={{ display: 'flex', marginTop: 16 }}>
          <SignatureBlock
            title="Convener"
            name={signatories.convener.name}
            signature={signatories.convener.signature}
            organisation="Event Organizing Committee (JSSAA)"
          />
          <SignatureBlock
            title="Secretary General"
            name={signatories.secretary_general.name}
            signature={signatories.secretary_general.signature}
            organisation="Jahapur Secondary School Alumni Association"
          />
          <SignatureBlock
            title="President"
            name={signatories.president.name}
            signature={signatories.president.signature}
            organisation="Jahapur Secondary School Alumni Association"
          />
        </div>

        <div style={{ textAlign: 'center', color: BLUE, fontWeight: 700, fontSize: 18, marginTop: 36 }}>
          ORGANISED BY JAHAPUR SECONDARY SCHOOL ALUMNI ASSOCIATION(JSSAA)
        </div>
        <div style={{ borderTop: '1px solid #ccc', marginTop: 16, paddingTop: 6, fontSize: 12.5 }}>
          <div>
            Address: Jahapur Secondary School Campus, Jahapur, Babuganj, Barishal. Contact: 01686787972, 01832133397,
            01707-431497
          </div>
          <div>
            Web: <span style={{ color: BLUE, textDecoration: 'underline' }}>www.jssalumni.org</span>, Email:{' '}
            <span style={{ color: BLUE, textDecoration: 'underline' }}>jssaa2025@gmail.com</span>
          </div>
        </div>

        <div style={{ flex: 1 }} />
      </div>
    </div>
  );
}
