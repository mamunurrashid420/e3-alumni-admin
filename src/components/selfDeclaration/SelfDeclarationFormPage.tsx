import type { ReactNode } from 'react';
import logo from '@/assets/logo.jpg';
import { LogoWatermark } from '@/components/print/PrintBits';
import { A4_HEIGHT_PX, A4_WIDTH_PX } from '@/lib/pdfFromElement';
import type { SelfDeclarationFormData } from '@/types/api';

// Kept in step with alumni-frontend/src/components/selfDeclaration/SelfDeclarationFormPage.tsx (same printed page).

export const SELF_DECLARATION_FORM_ROOT_ID = 'self-declaration-form';

const BORDER = '1px solid #000';

const PLEDGES: [string, string][] = [
  ['ক', 'বিদ্যালয় ও সংগঠনের স্বার্থকে সর্বোচ্চ অগ্রাধিকার দেব এবং সংগঠনের গঠনতন্ত্র, নীতিমালা ও সিদ্ধান্ত যথাযথভাবে মেনে চলবো।'],
  ['খ', 'দায়িত্ব পালনের ক্ষেত্রে জাত, লিঙ্গ, ধর্ম, বর্ণ, পেশা, মতাদর্শ, ভৌগোলিক বা সামাজিক পরিচয় নির্বিশেষে সকলের প্রতি সমান ও ন্যায়সঙ্গত আচরণ করবো।'],
  ['গ', 'ব্যক্তিগত, পারিবারিক, গোষ্ঠীগত বা রাজনৈতিক স্বার্থে সংগঠনের পদ বা প্রভাব ব্যবহার করবো না এবং স্বার্থের সংঘাত (Conflict of Interest) এড়িয়ে চলবো।'],
  ['ঘ', 'সকল কার্যক্রমে স্বচ্ছতা, জবাবদিহিতা ও নৈতিকতা বজায় রাখবো এবং আর্থিক অনিয়ম, দুর্নীতি, তহবিলের অপব্যবহার ও ক্ষমতার অপব্যবহারের বিরুদ্ধে অবস্থান করবো।'],
  ['ঙ', 'সংগঠনের সম্মান, ঐক্য ও সুনাম রক্ষায় সচেষ্ট থাকবো এবং বিভেদ, অসদাচরণ, হয়রানি, মানহানিকর বা অশালীন আচরণ, মিথ্যা তথ্য ছড়ানো (অনলাইন/অফলাইন) থেকে বিরত থাকবো।'],
];

const dmy = (iso: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB');
};

/** A value filled into the declaration sentence, underlined like a written-in blank. */
function Blank({ children, minWidth = 150 }: { children: ReactNode; minWidth?: number }) {
  return (
    <span
      style={{
        display: 'inline-block',
        minWidth,
        borderBottom: '1px dotted #000',
        fontWeight: 700,
        textAlign: 'center',
        padding: '0 6px',
      }}
    >
      {children || ' '}
    </span>
  );
}

const STATUS_LINE: Record<string, string> = {
  PENDING: 'Pending approval',
  REJECTED: 'Rejected',
};

/**
 * The association's self-declaration for executive committee members, filled in from a member's
 * declaration. A4 portrait; drawn off-screen and saved as a PDF.
 */
export function SelfDeclarationFormPage({ form }: { form: SelfDeclarationFormData }) {
  const statusLine =
    form.status === 'APPROVED'
      ? form.approved_at
        ? `Approved on ${dmy(form.approved_at)}`
        : 'Approved'
      : form.status
        ? STATUS_LINE[form.status] ?? ''
        : '';

  return (
    <div
      id={SELF_DECLARATION_FORM_ROOT_ID}
      style={{
        position: 'relative',
        width: A4_WIDTH_PX,
        height: A4_HEIGHT_PX,
        padding: '28px 34px 18px',
        boxSizing: 'border-box',
        overflow: 'hidden',
        background: '#ffffff',
        color: '#000000',
        fontFamily: '"Nirmala UI", "Noto Sans Bengali", "Segoe UI", Arial, sans-serif',
        fontSize: 15,
        lineHeight: 1.75,
      }}
    >
      <LogoWatermark src={logo} />
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          border: '1px solid #555',
          padding: '16px 28px 12px',
          boxSizing: 'border-box',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', lineHeight: 1.35 }}>
          <img src={logo} alt="" style={{ display: 'block', width: 84, height: 84, objectFit: 'contain', flexShrink: 0 }} />
          <div style={{ flex: 1, textAlign: 'center', minWidth: 0, paddingRight: 84 }}>
            <div style={{ fontSize: 16, fontWeight: 700 }}>JAHAPUR SECONDARY SCHOOL ALUMNI ASSOCIATION (JSSAA)</div>
            <div style={{ fontSize: 18, fontWeight: 700, marginTop: 2 }}>জাহাপুর মাধ্যমিক বিদ্যালয় অ্যালামনাই অ্যাসোসিয়েশন</div>
            <div style={{ fontSize: 12.5, marginTop: 2 }}>বন্ধন হোক শক্তি, স্মৃতি হোক প্রেরণা</div>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginTop: 22, lineHeight: 1.4 }}>
          <div style={{ fontSize: 21, fontWeight: 700 }}>স্ব-ঘোষণাপত্র (Self-Declaration Form)</div>
          {form.committee_term && <div style={{ fontSize: 14, marginTop: 4 }}>কমিটির মেয়াদ: {form.committee_term}</div>}
          {statusLine && <div style={{ fontSize: 11.5, color: '#444', marginTop: 2 }}>{statusLine}</div>}
        </div>

        {/* Declaration */}
        <div style={{ marginTop: 26 }}>
          আমি, <Blank minWidth={180}>{form.name}</Blank> পদবি <Blank minWidth={170}>{form.designation}</Blank> সদস্য{' '}নম্বর{' '}
          <Blank minWidth={120}>{form.member_no}</Blank> জাহাপুর মাধ্যমিক বিদ্যালয় অ্যালামনাই অ্যাসোসিয়েশন (JSSAA) এর
          নির্বাহী কমিটির একজন সদস্য হিসেবে দায়িত্ব গ্রহণ করছি এবং সম্পূর্ণ সততার সাথে নিম্নোক্ত অঙ্গীকারসমূহ করছি:
        </div>

        <div style={{ marginTop: 12, paddingLeft: 18 }}>
          {PLEDGES.map(([letter, text]) => (
            <div key={letter} style={{ display: 'flex', gap: 8, marginBottom: 8, textAlign: 'justify' }}>
              <span style={{ fontWeight: 700, flexShrink: 0, width: 22 }}>{letter})</span>
              <span>{text}</span>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 10, textAlign: 'justify' }}>
          উপরোক্ত ঘোষণার কোনো অংশ ভঙ্গ করলে সংগঠনের গঠনতন্ত্র অনুযায়ী শৃঙ্খলামূলক ব্যবস্থা গ্রহণ করা হতে পারে—যা আমি
          মেনে নিতে বাধ্য থাকবো। আমি এ ঘোষণা পূর্ণ বিবেচনা ও স্বেচ্ছায় প্রদান করলাম।
        </div>

        {/* Date and signature */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 48, lineHeight: 1.4 }}>
          <div>
            তারিখ: <span style={{ fontWeight: 700 }}>{dmy(form.date)}</span>
          </div>
          <div style={{ width: 230, textAlign: 'center' }}>
            <div style={{ height: 56, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
              {form.signature && (
                <img data-signature src={form.signature} alt="" style={{ display: 'block', maxHeight: 56, maxWidth: 210, objectFit: 'contain' }} />
              )}
            </div>
            <div style={{ borderTop: BORDER, paddingTop: 4 }}>স্বাক্ষর</div>
            <div style={{ fontSize: 13.5 }}>{form.name}</div>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            marginTop: 'auto',
            borderTop: BORDER,
            paddingTop: 3,
            textAlign: 'center',
            fontSize: 11.5,
            lineHeight: 1.4,
            fontFamily: '"Times New Roman", Times, serif',
          }}
        >
          <div>
            Address: Jahapur Secondary School Campus, Jahapur, Babuganj, Barishal. Contact: 01686787972, 01832133397,
            01707-431497
          </div>
          <div>Web: www.jssalumni.org , Email: jssaa2025@gmail.com</div>
        </div>
      </div>
    </div>
  );
}
