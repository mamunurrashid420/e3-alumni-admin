import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import logo from '@/assets/logo.jpg';
import { LogoWatermark } from '@/components/print/PrintBits';
import { A4_HEIGHT_PX, A4_WIDTH_PX } from '@/lib/pdfFromElement';
import { shrinkToFit } from '@/lib/shrinkToFit';
import type { RegistrationFormData } from '@/types/api';

export const MEMBERSHIP_FORM_ROOT_ID = 'membership-form';

const BORDER = '1px solid #000';
const PROOF_OPTIONS = [
  ['JSC', 'JSC'],
  ['EIGHT', 'Eight'],
  ['SSC', 'SSC'],
  ['METRIC_CERTIFICATE', 'Metric Certificate'],
  ['MARK_SHEET', 'Marksheet'],
  ['OTHERS', 'Others'],
] as const;
const T_SHIRT_SIZES = ['5XL', '4XL', 'XXXL', 'XXL', 'XL', 'L', 'M', 'S'];
const PAYMENT_YEARS = ['1', '2', '3', '4', '5', '10', '15', '20'];

/** A tick box; drawn with borders because html2canvas renders tick glyphs unreliably. */
function Box({ checked }: { checked: boolean }) {
  return (
    <span
      style={{
        position: 'relative',
        display: 'inline-block',
        width: 13,
        height: 13,
        border: '1.2px solid #000',
        marginRight: 5,
        flexShrink: 0,
        // html2canvas draws text a few px lower than the browser lays it out; move the box to match.
        top: 3,
        background: '#fff',
      }}
    >
      {checked && (
        <span
          style={{
            position: 'absolute',
            left: 3.5,
            top: -1,
            width: 5,
            height: 10,
            borderRight: '2.2px solid #000',
            borderBottom: '2.2px solid #000',
            transform: 'rotate(40deg)',
          }}
        />
      )}
    </span>
  );
}

function Choice({ checked, children }: { checked: boolean; children: ReactNode }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap', fontWeight: checked ? 700 : 400 }}>
      <Box checked={checked} />
      {children}
    </span>
  );
}

// Text is drawn ~3px low by html2canvas, so cells get less top and more bottom padding to look centred.
const TEXT_PAD = '1px 8px 7px';
const cell: CSSProperties = { borderRight: BORDER, padding: TEXT_PAD, display: 'flex', alignItems: 'center' };

/** One form row: number + label, a colon column, then the value area. */
function Row({
  no,
  label,
  children,
  minHeight = 29,
  colon = true,
}: {
  no: string;
  label: ReactNode;
  children: ReactNode;
  minHeight?: number;
  colon?: boolean;
}) {
  return (
    <div style={{ display: 'flex', borderBottom: BORDER, minHeight }}>
      <div style={{ ...cell, width: 238, flexShrink: 0, alignItems: 'flex-start' }}>
        {no}. {label}
      </div>
      <div style={{ ...cell, width: 18, flexShrink: 0, justifyContent: 'center', padding: '1px 0 7px', alignItems: 'flex-start' }}>
        {colon ? ':' : ''}
      </div>
      <div style={{ flex: 1, display: 'flex', alignItems: 'stretch', minWidth: 0 }}>{children}</div>
    </div>
  );
}

/** The value area of a row: plain text, or equal cells separated by rules. */
function Value({ children }: { children: ReactNode }) {
  return <div style={{ padding: TEXT_PAD, display: 'flex', alignItems: 'center', flex: 1, wordBreak: 'break-word' }}>{children}</div>;
}

function Cells({ children }: { children: ReactNode[] }) {
  return (
    <>
      {children.map((child, i) => (
        <div
          key={i}
          style={{
            flex: 1,
            padding: '1px 6px 7px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRight: i < children.length - 1 ? BORDER : undefined,
            minWidth: 0,
          }}
        >
          {child}
        </div>
      ))}
    </>
  );
}

const money = (value: string | number | null): string => {
  if (value === null || value === '') return '';
  const n = Number(value);
  return Number.isFinite(n) ? `Tk ${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}` : String(value);
};

const dmy = (iso: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB');
};

/**
 * The association's membership form (constitution Appendix 04), filled in from an application or a
 * member's record. A4 portrait; drawn off-screen and saved as a PDF.
 */
export function MembershipFormPage({ form }: { form: RegistrationFormData }) {
  const contentRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => shrinkToFit(contentRef.current), [form]);

  const years = form.payment_years === null ? '' : String(form.payment_years).trim();
  const yearsListed = PAYMENT_YEARS.includes(years);
  const lifetime = form.membership_type === 'LIFETIME';

  return (
    <div
      id={MEMBERSHIP_FORM_ROOT_ID}
      style={{
        position: 'relative',
        width: A4_WIDTH_PX,
        height: A4_HEIGHT_PX,
        padding: '28px 34px 18px',
        boxSizing: 'border-box',
        overflow: 'hidden',
        background: '#ffffff',
        color: '#000000',
        fontFamily: 'Calibri, "Segoe UI", Arial, "Nirmala UI", "Noto Sans Bengali", sans-serif',
        fontSize: 14,
        lineHeight: 1.3,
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
          border: '1px solid #555',
          padding: '12px 10px 0',
          boxSizing: 'border-box',
        }}
      >
        {/* Header: logo, names, photo */}
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <img src={logo} alt="" style={{ display: 'block', width: 88, height: 88, objectFit: 'contain', flexShrink: 0 }} />
          <div style={{ flex: 1, textAlign: 'center', minWidth: 0 }}>
            <div style={{ fontSize: 17, fontWeight: 700 }}>JAHAPUR SECONDARY SCHOOL ALUMNI ASSOCIATION (JSSAA)</div>
            <div style={{ fontSize: 18, fontWeight: 700, marginTop: 2, whiteSpace: 'nowrap' }}>জাহাপুর মাধ্যমিক বিদ্যালয় অ্যালামনাই অ্যাসোসিয়েশন</div>
            <div style={{ fontSize: 12.5, marginTop: 2 }}>বন্ধন হোক শক্তি, স্মৃতি হোক প্রেরণা</div>
            <div style={{ fontSize: 20, fontWeight: 700, marginTop: 14 }}>Membership Form</div>
            {form.submitted_at && (
              <div style={{ fontSize: 11.5, color: '#444', marginTop: 1 }}>Submitted on {dmy(form.submitted_at)}</div>
            )}
          </div>
          <div
            style={{
              width: 108,
              height: 128,
              border: BORDER,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              fontWeight: 700,
              fontSize: 13,
              overflow: 'hidden',
              background: '#fff',
              flexShrink: 0,
            }}
          >
            {form.photo ? (
              <img src={form.photo} alt="" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <span>
                Passport size
                <br />
                Photograph
              </span>
            )}
          </div>
        </div>
        <div style={{ width: 230, border: BORDER, padding: '3px 10px 7px', fontWeight: 700, marginTop: -26 }}>
          Membership No: <span style={{ fontWeight: 400 }}>{form.membership_no ?? ''}</span>
        </div>

        {/* Form table */}
        <div style={{ borderTop: BORDER, borderLeft: BORDER, borderRight: BORDER, marginTop: 8, background: 'rgba(255,255,255,0.35)' }}>
          <Row no="01" label="Membership Type*">
            <Cells>
              {[
                <Choice key="g" checked={form.membership_type === 'GENERAL'}>General Member</Choice>,
                <Choice key="l" checked={lifetime}>Lifetime Member</Choice>,
                <Choice key="a" checked={form.membership_type === 'ASSOCIATE'}>Associate Member</Choice>,
              ]}
            </Cells>
          </Row>
          <Row no="02" label="Full Name*">
            <Value>{form.full_name}</Value>
          </Row>
          <Row no="03" label="Name (Bangla)*">
            <Value>{form.name_bangla}</Value>
          </Row>
          <Row no="04" label="Father’s Name*">
            <Value>{form.father_name}</Value>
          </Row>
          <Row no="05" label="Mother’s Name">
            <Value>{form.mother_name}</Value>
          </Row>
          <Row no="06" label="Gender*">
            <Cells>
              {[
                <Choice key="m" checked={form.gender === 'MALE'}>Male</Choice>,
                <Choice key="f" checked={form.gender === 'FEMALE'}>Female</Choice>,
                <Choice key="o" checked={form.gender === 'OTHER'}>Other</Choice>,
              ]}
            </Cells>
          </Row>
          <Row no="07" label="Year of Passing/Batch*">
            <Cells>
              {[
                <Choice key="j" checked={form.jsc_year !== null}>JSC</Choice>,
                <span key="jy">Year: {form.jsc_year ?? ''}</span>,
                <Choice key="s" checked={form.ssc_year !== null}>SSC</Choice>,
                <span key="sy">Year: {form.ssc_year ?? ''}</span>,
              ]}
            </Cells>
          </Row>
          <Row no="08" label="Studentship Proof Copy">
            <Value>
              <span style={{ display: 'flex', flexWrap: 'wrap', columnGap: 12, rowGap: 2 }}>
                {PROOF_OPTIONS.map(([value, label]) => (
                  <Choice key={value} checked={form.studentship_proof_type === value}>
                    {label}
                  </Choice>
                ))}
              </span>
            </Value>
          </Row>
          <Row no="09" label="Highest Educational Degree">
            <Value>{form.highest_educational_degree}</Value>
          </Row>
          <Row no="10" label="Present Address*" minHeight={42}>
            <Value>{form.present_address}</Value>
          </Row>
          <Row no="11" label="Permanent Address*" minHeight={42}>
            <Value>{form.permanent_address}</Value>
          </Row>
          <Row no="12" label="Email">
            <Value>{form.email}</Value>
          </Row>
          <Row no="13" label="Mobile/Phone Number*">
            <Value>{form.mobile_number}</Value>
          </Row>
          <Row no="14" label="Profession*">
            <div style={{ ...cell, flex: 1 }}>{form.profession}</div>
            <div style={{ ...cell, width: 118, flexShrink: 0 }}>15. Designation</div>
            <Value>{form.designation}</Value>
          </Row>
          <Row no="16" label="Institute Name/Workplace">
            <Value>{form.institute_name}</Value>
          </Row>
          <Row no="17" label="T-shirt Size*" colon={false}>
            <Cells>
              {T_SHIRT_SIZES.map((size) => (
                <Choice key={size} checked={form.t_shirt_size === size}>
                  {size}
                </Choice>
              ))}
            </Cells>
          </Row>
          <Row no="18" label="Blood Group*">
            <div style={{ ...cell, flex: 1 }}>{form.blood_group}</div>
            <div style={{ ...cell, width: 118, flexShrink: 0 }}>19. Entry Fee</div>
            <Value>{money(form.entry_fee)}</Value>
          </Row>
          <Row no="20" label="Yearly Fee (In Taka)*">
            <Cells>
              {[
                <Choice key="g" checked={form.membership_type === 'GENERAL'}>500 (General)</Choice>,
                <Choice key="l" checked={lifetime}>10,000 (Lifetime)</Choice>,
                <Choice key="a" checked={form.membership_type === 'ASSOCIATE'}>300 (Associate)</Choice>,
              ]}
            </Cells>
          </Row>
          <Row no="21" label="Number of years for payment" colon={false}>
            <Value>
              {lifetime && !yearsListed ? (
                <span>Lifetime</span>
              ) : (
                <span style={{ display: 'flex', flexWrap: 'wrap', columnGap: 14, rowGap: 2 }}>
                  {PAYMENT_YEARS.map((y) => (
                    <Choice key={y} checked={years === y}>
                      {y === '1' ? '1 Year' : `${y} Years`}
                    </Choice>
                  ))}
                  {!yearsListed && years !== '' && <span>{years}</span>}
                </span>
              )}
            </Value>
          </Row>
          <Row no="22" label="Total Paid Amount with Receipt*">
            <Value>{money(form.total_paid_amount)}</Value>
          </Row>
        </div>

        {/* Declaration */}
        <div style={{ textAlign: 'center', fontWeight: 700, marginTop: 8 }}>Declaration:</div>
        <div style={{ fontSize: 13.5, textAlign: 'justify', padding: '0 4px' }}>
          The above information is correct. I must obey the rules &amp; regulations as per the constitution of this
          association. I will not demand my paid amount as the entry fee for membership even after
          cancellation/rejection/withdrawal of membership.
        </div>

        {/* Signatures */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
          <div style={{ width: 210, textAlign: 'center' }}>
            <div style={{ height: 40, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
              {form.signature && (
                <img data-signature src={form.signature} alt="" style={{ display: 'block', maxHeight: 44, maxWidth: 190, objectFit: 'contain' }} />
              )}
            </div>
            <div style={{ borderTop: BORDER, paddingTop: 2 }}>Applicant Signature</div>
          </div>
        </div>
        <div style={{ textAlign: 'center', fontWeight: 700, textDecoration: 'underline' }}>Approved by</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24 }}>
          <div style={{ width: 190, borderTop: BORDER, paddingTop: 2 }}>General Secretary</div>
          <div style={{ width: 130, borderTop: BORDER, paddingTop: 2, textAlign: 'right' }}>President</div>
        </div>

        <div style={{ flex: '1 0 12px' }} />

        {/* Footer */}
        <div
          style={{
            borderTop: BORDER,
            // Kept on the footer, not the frame, so shrinkToFit counts it.
            padding: '3px 0 12px',
            textAlign: 'center',
            fontSize: 11.5,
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
