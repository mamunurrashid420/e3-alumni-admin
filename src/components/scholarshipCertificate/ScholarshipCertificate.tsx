import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import logo from '@/assets/logo.jpg';
import { Fill } from '@/components/print/PrintBits';
import { formatDmy, formatRollNumber } from '@/lib/admitCardDefaults';
import {
  classText,
  examNameInText,
  pronounText,
  registrationNumber,
  relationText,
  withHonorific,
} from '@/lib/certificateText';
import { A4_LANDSCAPE_HEIGHT_PX, A4_LANDSCAPE_WIDTH_PX } from '@/lib/pdfFromElement';
import { shrinkToFit } from '@/lib/shrinkToFit';
import type { Scholarship, ScholarshipApplication, ScholarshipSignatories } from '@/types/api';
import './certificateFonts.css';

export const SCHOLARSHIP_CERTIFICATE_ROOT_ID = 'scholarship-certificate';

const ORG = 'JAHAPUR SECONDARY SCHOOL ALUMNI ASSOCIATION';

/**
 * html2canvas finds the text baseline with a hidden 1px GIF, which Tailwind's `img { display: block }` breaks: text
 * is then drawn too low and the lines under it cut through. Mounted with the certificate, so other pages keep theirs.
 */
const BASELINE_FIX = 'img[src^="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP"] { display: inline !important; }';

const DARK_GREEN = '#18352f';
const GREEN = '#174b3d';
const GOLD = '#b28a43';
const INK = '#26332f';
const GREY = '#68736d';

/** The client's design is measured in points on a 842 x 595 pt page; this turns its numbers into page pixels. */
const pt = (n: number) => (n * A4_LANDSCAPE_WIDTH_PX) / 842;

/** Text size (pt) for a single line: `size`, or smaller when the text would be wider than `width`. */
const lineSize = (text: string, size: number, width: number) => Math.min(size, width / (text.length * 0.8));

interface BoxProps {
  /** Position from the page's top left corner, in pt. */
  x: number;
  y: number;
  width: number;
  height?: number;
  style?: CSSProperties;
  children?: ReactNode;
}

function Box({ x, y, width, height, style, children }: BoxProps) {
  return (
    <div
      style={{
        position: 'absolute',
        left: pt(x),
        top: pt(y),
        width: pt(width),
        height: height === undefined ? undefined : pt(height),
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** One line of text whose middle sits at `middle`. */
function TextLine({
  x = 62,
  width = 718,
  middle,
  size,
  align = 'center',
  style,
  children,
}: {
  x?: number;
  width?: number;
  middle: number;
  size: number;
  align?: 'left' | 'center' | 'right';
  style?: CSSProperties;
  children: ReactNode;
}) {
  const height = size * 1.6;
  return (
    <Box
      x={x}
      y={middle - height / 2}
      width={width}
      height={height}
      style={{ fontSize: pt(size), lineHeight: `${pt(height)}px`, textAlign: align, whiteSpace: 'nowrap', ...style }}
    >
      {children}
    </Box>
  );
}

function Rule({ x, y, width, color, thickness }: { x: number; y: number; width: number; color: string; thickness: number }) {
  return <Box x={x} y={y} width={width} style={{ height: Math.max(1, pt(thickness)), background: color }} />;
}

function Diamond({ x, y }: { x: number; y: number }) {
  return <Box x={x - 3} y={y - 3} width={6} height={6} style={{ background: GOLD, transform: 'rotate(45deg)' }} />;
}

/** The two nested angles and the diamond in a corner of the frame. */
function Corner({ right, bottom }: { right?: boolean; bottom?: boolean }) {
  const angle = (inset: number, length: number, color: string, thickness: number) => {
    const line = `${thickness}px solid ${color}`;
    return (
      <Box
        x={right ? 842 - inset - length : inset}
        y={bottom ? 595.3 - inset - length : inset}
        width={length}
        height={length}
        style={{ [right ? 'borderRight' : 'borderLeft']: line, [bottom ? 'borderBottom' : 'borderTop']: line }}
      />
    );
  };
  return (
    <>
      {angle(37, 38, GOLD, 1.5)}
      {angle(42, 19, GREEN, 1)}
      <Diamond x={right ? 797 : 45} y={bottom ? 550 : 45} />
    </>
  );
}

function Frame() {
  const border = (inset: number, radius: number, thickness: number, color: string) => (
    <Box
      x={inset}
      y={inset}
      width={842 - 2 * inset}
      height={595.3 - 2 * inset}
      style={{ border: `${thickness}px solid ${color}`, borderRadius: pt(radius) }}
    />
  );
  return (
    <>
      <Box x={42} y={38} width={758} height={519} style={{ background: '#f7f4ea', borderRadius: pt(8) }} />
      {border(13.5, 15, 4, DARK_GREEN)}
      {border(21.3, 12, 2, GOLD)}
      {border(29.7, 9, 1, GREEN)}
      <Corner />
      <Corner right />
      <Corner bottom />
      <Corner right bottom />
    </>
  );
}

/** A filled value on its line, or the blank line when there is nothing to print. */
function Value({ value, blank }: { value: string | null; blank: number }) {
  return (
    <Fill
      value={value}
      minWidth={pt(blank)}
      style={{ borderBottom: `1px solid ${GREY}`, fontWeight: value ? 700 : undefined }}
    />
  );
}

/** A saved signature on its line (blank for a pen signature when there is none), with the post below it. */
function Signatory({ middle, title, signature }: { middle: number; title: string; signature: string | null }) {
  const at = { x: middle - 90, width: 180 };
  return (
    <>
      {signature ? (
        <Box
          x={middle - 62}
          y={438}
          width={124}
          height={31}
          style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}
        >
          <img data-signature src={signature} alt="" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
        </Box>
      ) : null}
      <Rule x={middle - 62} y={470} width={124} color={GREY} thickness={0.7} />
      <TextLine {...at} middle={482} size={9.5} style={{ fontWeight: 700, color: GREEN }}>
        {title}
      </TextLine>
      <TextLine {...at} middle={495.5} size={8} style={{ color: GREY }}>
        JSSAA
      </TextLine>
    </>
  );
}

interface ScholarshipCertificateProps {
  application: ScholarshipApplication;
  scholarship: Scholarship;
  signatories: ScholarshipSignatories;
}

/** Scholarship certificate for a winner, laid out after the client's December 2026 design (A4 landscape). */
export function ScholarshipCertificate({ application, scholarship, signatories }: ScholarshipCertificateProps) {
  const bodyRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => shrinkToFit(bodyRef.current), [application, scholarship]);

  const reg = registrationNumber(application, scholarship);
  const examTitle = (scholarship.exam_title ?? '').toUpperCase();
  const name = application.applicant_name;
  const father = application.father_name?.trim();
  const mother = application.mother_name?.trim();

  return (
    <div
      id={SCHOLARSHIP_CERTIFICATE_ROOT_ID}
      style={{
        position: 'relative',
        width: A4_LANDSCAPE_WIDTH_PX,
        height: A4_LANDSCAPE_HEIGHT_PX,
        overflow: 'hidden',
        background: '#fffefa',
        color: INK,
        fontFamily: '"Certificate Serif", "DejaVu Serif", Georgia, "Nirmala UI", "Noto Sans Bengali", serif',
      }}
    >
      <style>{BASELINE_FIX}</style>
      <Frame />

      {/* Header. The logo file is a square with grey corners, so it is cropped to its round badge. */}
      <Box x={66} y={54} width={74} height={74} style={{ borderRadius: '50%', overflow: 'hidden' }}>
        <img src={logo} alt="" style={{ display: 'block', width: '108%', maxWidth: 'none', height: '108%', margin: '-4%' }} />
      </Box>
      <TextLine x={150} width={598} middle={62.5} size={17.5} style={{ fontWeight: 700, color: GREEN }}>
        {ORG}
      </TextLine>
      <TextLine x={150} width={598} middle={83.5} size={9.5} style={{ fontWeight: 700 }}>
        JAHAPUR, BABUGANJ, BARISHAL
      </TextLine>
      <TextLine x={150} width={598} middle={98} size={8.5} style={{ fontWeight: 700, color: GOLD }}>
        ESTD. 2025
      </TextLine>
      <Rule x={150} y={144.4} width={630} color={GOLD} thickness={1.15} />
      <Diamond x={449} y={145} />

      <TextLine middle={167} size={lineSize(examTitle, 11.25, 716)} style={{ fontWeight: 700, color: DARK_GREEN }}>
        {examTitle}
      </TextLine>
      <TextLine middle={198} size={25} style={{ fontWeight: 700, color: GOLD }}>
        C E R T I F I C A T E
      </TextLine>
      <Rule x={349} y={217.6} width={144} color={GREEN} thickness={0.75} />

      <TextLine x={67} width={45} middle={244} size={9} align="left" style={{ fontWeight: 700 }}>
        Sl. No.:
      </TextLine>
      <TextLine x={112} width={135} middle={243} size={9.5} style={{ fontWeight: 700 }}>
        {application.certificate_serial != null ? formatRollNumber(application.certificate_serial) : ''}
      </TextLine>
      <Rule x={112} y={249} width={135} color={GREY} thickness={0.7} />
      <TextLine x={475} width={300} middle={244} size={9} align="right" style={{ fontWeight: 700 }}>
        Registration No.: <Value value={reg ? reg.replace('/', ' / ') : null} blank={115} />
      </TextLine>

      <TextLine middle={275.5} size={12} style={{ fontStyle: 'italic', color: GREY }}>
        This is to certify that
      </TextLine>
      <TextLine middle={299} size={lineSize(name, 17, 640)} style={{ fontWeight: 700, color: GREEN }}>
        {name}
      </TextLine>
      <Rule x={220} y={310.5} width={402} color={GREEN} thickness={1.05} />

      {/* Long names or school names wrap; the text then shrinks to stay clear of the signatures. */}
      <Box x={62} y={318} width={718} height={122}>
        <div ref={bodyRef} style={{ width: '100%', height: '100%', transformOrigin: '0 0' }}>
          <div style={{ textAlign: 'center', fontSize: pt(9.75), lineHeight: `${pt(23)}px` }}>
            <div>
              {relationText(application.gender)} {father ? null : 'Mr. '}
              <Value value={father ? withHonorific('Mr.', father) : null} blank={145} /> and {mother ? null : 'Mrs. '}
              <Value value={mother ? withHonorific('Mrs.', mother) : null} blank={145} />
            </div>
            <div>
              a student of <Value value={application.school_name} blank={213} />, bearing Registration No.{' '}
              <Value value={reg} blank={78} />,
            </div>
            <div>
              {classText(application.class_or_grade) ?? (
                <>
                  Class <Value value={null} blank={60} />
                </>
              )}
              , has successfully participated in the {examNameInText(scholarship.exam_title)} held on{' '}
              <Value value={formatDmy(scholarship.exam_date) || null} blank={68} />
            </div>
            <div>
              and has been awarded the <Value value={application.scholarship_grade} blank={126} /> Scholarship by the {ORG}.
            </div>
            <div
              style={{ marginTop: pt(2.5), fontSize: pt(11), fontWeight: 700, fontStyle: 'italic', color: GREEN }}
            >
              We wish {pronounText(application.gender)} every success in life.
            </div>
          </div>
        </div>
      </Box>

      <Signatory middle={185} title="Convener" signature={signatories.convener.signature} />
      <Signatory middle={421} title="Secretary General" signature={signatories.secretary_general.signature} />
      <Signatory middle={657} title="President" signature={signatories.president.signature} />

      <TextLine x={67} width={150} middle={530.5} size={8.7} align="left" style={{ fontWeight: 700 }}>
        Date of publication of results:
      </TextLine>
      <TextLine x={217} width={138} middle={529.5} size={9} style={{ fontWeight: 700 }}>
        {formatDmy(scholarship.results_published_on)}
      </TextLine>
      <Rule x={217} y={535.3} width={138} color={GREY} thickness={0.7} />
      <TextLine x={477} width={300} middle={544} size={7.2} align="right" style={{ fontStyle: 'italic', color: GREY }}>
        JSSAA &nbsp;•&nbsp; EDUCATION &nbsp;•&nbsp; EXCELLENCE &nbsp;•&nbsp; ALUMNI
      </TextLine>
    </div>
  );
}
