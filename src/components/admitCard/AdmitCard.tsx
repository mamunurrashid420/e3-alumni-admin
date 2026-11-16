import logo from '@/assets/logo.jpg';
import { Bullet, Fill, SignatureBlock, Watermark } from '@/components/print/PrintBits';
import { formatDmy, formatRollNumber } from '@/lib/admitCardDefaults';
import { A4_HEIGHT_PX, A4_WIDTH_PX } from '@/lib/pdfFromElement';
import type { Scholarship, ScholarshipApplication } from '@/types/api';

export const ADMIT_CARD_ROOT_ID = 'admit-card';

const GOLD = '#E8A317';
const BLUE = '#1F5FAD';
const GENDER_LABELS = { MALE: 'Male', FEMALE: 'Female', OTHER: 'Other' } as const;

interface AdmitCardProps {
  application: ScholarshipApplication;
  scholarship: Scholarship;
  photoDataUrl: string | null;
}

function Detail({ label, value, minWidth }: { label: string; value: string | null | undefined; minWidth?: number }) {
  return (
    <span>
      <strong>{label}:</strong> <Fill value={value} minWidth={minWidth} />
    </span>
  );
}

/** Splits "Label: text" so the label prints bold, as in the client's design. */
function Instruction({ line }: { line: string }) {
  const colon = line.indexOf(':');
  if (colon <= 0) {
    return <Bullet>{line}</Bullet>;
  }
  return (
    <Bullet>
      <strong>{line.slice(0, colon + 1)}</strong>
      {line.slice(colon + 1)}
    </Bullet>
  );
}

/** Admit card for a scholarship exam, laid out after the client's design (A4 portrait). */
export function AdmitCard({ application, scholarship, photoDataUrl }: AdmitCardProps) {
  const subjects = scholarship.exam_subjects ?? [];
  const instructions = (scholarship.exam_instructions ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <div
      id={ADMIT_CARD_ROOT_ID}
      style={{
        position: 'relative',
        width: A4_WIDTH_PX,
        height: A4_HEIGHT_PX,
        padding: '36px 52px 28px',
        boxSizing: 'border-box',
        overflow: 'hidden',
        background: '#ffffff',
        color: '#000000',
        fontFamily: '"Times New Roman", Times, "Nirmala UI", "Noto Sans Bengali", serif',
        fontSize: 14.5,
        lineHeight: 1.35,
      }}
    >
      <Watermark />
      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', height: '100%' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
          <img src={logo} alt="" style={{ width: 92, height: 92, objectFit: 'contain', flexShrink: 0 }} />
          <div style={{ flex: 1, textAlign: 'center', color: GOLD, fontWeight: 700, paddingTop: 4 }}>
            <div style={{ fontSize: 17 }}>JAHAPUR SECONDARY SCHOOL ALUMNI ASSOCIATION(JSSAA)</div>
            <div style={{ fontSize: 16, marginTop: 10 }}>ADMIT CARD</div>
            <div style={{ fontSize: 15, marginTop: 10 }}>{scholarship.exam_title}</div>
          </div>
          <div
            style={{
              width: 108,
              height: 128,
              flexShrink: 0,
              border: '1px solid #000',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#fff',
              fontWeight: 700,
              fontSize: 18,
            }}
          >
            {photoDataUrl ? (
              <img src={photoDataUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              'Photo'
            )}
          </div>
        </div>

        <div style={{ marginTop: 14 }}>
          <strong>Exam Centre:</strong> {scholarship.exam_centre}
        </div>

        {/* Candidate details */}
        <div style={{ fontWeight: 700, marginTop: 16 }}>CANDIDATE DETAILS</div>
        <div style={{ marginTop: 6 }}>
          <Bullet>
            <Detail
              label="Roll No."
              value={application.roll_number != null ? formatRollNumber(application.roll_number) : null}
            />
          </Bullet>
          <Bullet>
            <Detail label="School Name" value={application.school_name} minWidth={420} />
          </Bullet>
          <Bullet>
            <Detail label="EIIN" value={application.eiin} />
          </Bullet>
          <Bullet>
            <Detail label="Class" value={application.class_or_grade} />
          </Bullet>
          <Bullet>
            <Detail label="Name of Student" value={application.applicant_name} minWidth={400} />
          </Bullet>
          <Bullet>
            <Detail label="Father's Name" value={application.father_name} minWidth={400} />
          </Bullet>
          <Bullet>
            <Detail label="Mother's Name" value={application.mother_name} minWidth={400} />
          </Bullet>
          <Bullet>
            <span style={{ display: 'inline-flex', flexWrap: 'wrap', columnGap: 40 }}>
              <Detail label="Date of Birth" value={formatDmy(application.date_of_birth)} />
              <Detail label="Gender" value={application.gender ? GENDER_LABELS[application.gender] : null} />
            </span>
          </Bullet>
        </div>

        <div style={{ borderTop: '1px solid #999', margin: '12px 0 10px' }} />

        {/* Subjects */}
        <div style={{ fontWeight: 700 }}>EXAMINATION SUBJECTS</div>
        <table style={{ borderCollapse: 'separate', borderSpacing: 3, marginTop: 4, marginLeft: -3 }}>
          <tbody>
            <tr>
              {subjects.map((subject, i) => (
                <td
                  key={i}
                  style={{
                    border: '2px solid #000',
                    verticalAlign: 'top',
                    padding: '2px 6px',
                    height: 52,
                    fontWeight: 700,
                    minWidth: 60,
                  }}
                >
                  {i + 1}. {subject}
                </td>
              ))}
            </tr>
          </tbody>
        </table>

        {/* Candidate signature */}
        <div style={{ marginTop: 30, width: 260 }}>
          <div style={{ borderBottom: '2px dotted #000', height: 4 }} />
          <div style={{ fontWeight: 700, marginTop: 2 }}>Candidate&rsquo;s Signature</div>
        </div>

        {/* Instructions */}
        <div style={{ fontWeight: 700, marginTop: 18 }}>INSTRUCTIONS TO THE CANDIDATES</div>
        <div style={{ marginTop: 6 }}>
          {instructions.map((line, i) => (
            <Instruction key={i} line={line} />
          ))}
        </div>

        {/* Authorization */}
        <div style={{ fontWeight: 700, fontSize: 16, marginTop: 18 }}>OFFICIAL AUTHORIZATION</div>
        <div style={{ display: 'flex', marginTop: 6 }}>
          <SignatureBlock
            title="Convener"
            organisation="Sub-Committee of Education, Technology & Research Affairs (JSSAA)"
          />
          <SignatureBlock title="Secretary General" organisation="Jahapur Secondary School Alumni Association" />
          <SignatureBlock title="President" organisation="Jahapur Secondary School Alumni Association" />
        </div>

        <div style={{ flex: 1 }} />

        <div style={{ textAlign: 'center', color: BLUE, fontWeight: 700, fontSize: 15 }}>
          ORGANISED BY JAHAPUR SECONDARY SCHOOL ALUMNI ASSOCIATION(JSSAA)
        </div>
        <div style={{ borderTop: '1px solid #ccc', marginTop: 10, paddingTop: 6, fontSize: 12.5 }}>
          <div>
            Address: Jahapur Secondary School Campus, Jahapur, Babuganj, Barishal. Contact: 01686787972, 01832133397,
            01707-431497
          </div>
          <div>
            Web: <span style={{ color: BLUE, textDecoration: 'underline' }}>www.jssalumni.org</span>, Email:{' '}
            <span style={{ color: BLUE, textDecoration: 'underline' }}>jssaa2025@gmail.com</span>
          </div>
        </div>
      </div>
    </div>
  );
}
