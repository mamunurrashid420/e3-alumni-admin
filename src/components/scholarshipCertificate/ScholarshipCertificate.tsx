import logo from '@/assets/logo.jpg';
import { Fill } from '@/components/print/PrintBits';
import { formatDmy, formatRollNumber } from '@/lib/admitCardDefaults';
import { pronounText, registrationNumber, relationText, withHonorific } from '@/lib/certificateText';
import { A4_HEIGHT_PX, A4_WIDTH_PX } from '@/lib/pdfFromElement';
import type { Scholarship, ScholarshipApplication } from '@/types/api';

export const SCHOLARSHIP_CERTIFICATE_ROOT_ID = 'scholarship-certificate';

const ORG = 'JAHAPUR SECONDARY SCHOOL ALUMNI ASSOCIATION';

interface ScholarshipCertificateProps {
  application: ScholarshipApplication;
  scholarship: Scholarship;
}

function Signatory({ title, organisation }: { title: string; organisation: string }) {
  return (
    <div style={{ flex: 1 }}>
      <div style={{ height: 56 }} />
      <div style={{ borderTop: '1px solid #000', width: '80%', marginBottom: 4 }} />
      <div>{title}</div>
      <div>{organisation}</div>
    </div>
  );
}

/** Scholarship certificate for a winner, laid out after the client's "Certificate of Scholarship" file (A4 portrait). */
export function ScholarshipCertificate({ application, scholarship }: ScholarshipCertificateProps) {
  const reg = registrationNumber(application, scholarship);
  const serif = '"Times New Roman", Times, "Nirmala UI", "Noto Sans Bengali", serif';

  return (
    <div
      id={SCHOLARSHIP_CERTIFICATE_ROOT_ID}
      style={{
        width: A4_WIDTH_PX,
        height: A4_HEIGHT_PX,
        padding: '70px 72px 40px',
        boxSizing: 'border-box',
        overflow: 'hidden',
        background: '#ffffff',
        color: '#000000',
        fontFamily: 'Calibri, Carlito, Arial, "Nirmala UI", sans-serif',
        fontSize: 16,
        lineHeight: 1.5,
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
        <img src={logo} alt="" style={{ width: 120, height: 120, objectFit: 'contain', flexShrink: 0 }} />
        <div style={{ flex: 1, textAlign: 'center', fontFamily: serif, fontWeight: 700, lineHeight: 1.2 }}>
          <div style={{ fontSize: 22 }}>{ORG}</div>
          <div style={{ fontSize: 15, marginTop: 4 }}>JAHAPUR, BABUGANJ, BARISAL</div>
          <div style={{ fontSize: 13, fontWeight: 400, fontFamily: 'Calibri, Carlito, Arial, sans-serif' }}>ESTD-2025</div>
          <div style={{ fontSize: 18, marginTop: 4 }}>{scholarship.exam_title}</div>
        </div>
      </div>

      <div style={{ textAlign: 'center', fontFamily: serif, fontWeight: 700, fontSize: 18, marginTop: 28 }}>
        CERTIFICATE
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 44 }}>
        <span>
          Sl. No.{' '}
          <Fill
            value={application.certificate_serial != null ? formatRollNumber(application.certificate_serial) : null}
            minWidth={70}
          />
        </span>
        <span>
          Registration No.: <Fill value={reg} minWidth={90} />
        </span>
      </div>

      <div style={{ textAlign: 'center', marginTop: 28 }}>This is to certify that</div>
      <div style={{ textAlign: 'center', marginTop: 18, fontSize: 22, fontWeight: 700, fontFamily: serif }}>
        <Fill value={application.applicant_name} minWidth={320} />
      </div>

      <p style={{ textAlign: 'justify', marginTop: 18 }}>
        {relationText(application.gender)}{' '}
        <Fill value={application.father_name ? withHonorific('Mr.', application.father_name) : null} minWidth={170} /> and{' '}
        <Fill value={application.mother_name ? withHonorific('Mrs.', application.mother_name) : null} minWidth={170} />, student of{' '}
        <Fill value={application.school_name} minWidth={260} /> bearing Reg. No. <Fill value={reg} minWidth={80} /> class:{' '}
        <Fill value={application.class_or_grade} minWidth={70} /> has come out successfully achieving{' '}
        <Fill value={application.scholarship_grade} minWidth={150} /> Scholarship organized and awarded by{' '}
        <span style={{ fontFamily: serif }}>{ORG}.</span>
      </p>

      <p style={{ marginTop: 40 }}>We wish {pronounText(application.gender)} ever success in life.</p>

      <div style={{ display: 'flex', marginTop: 40 }}>
        <Signatory title="Convenor" organisation="Sub-committee of JSSAA" />
        <Signatory title="Secretary General" organisation="JSSAA" />
        <Signatory title="President" organisation="JSSAA" />
      </div>

      <div style={{ marginTop: 36 }}>
        Date of publication of Results: <Fill value={formatDmy(scholarship.results_published_on)} minWidth={140} />
      </div>
    </div>
  );
}
