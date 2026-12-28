import logo from '@/assets/logo.jpg';
import { LogoWatermark } from '@/components/print/PrintBits';
import { A4_HEIGHT_PX, A4_WIDTH_PX } from '@/lib/pdfFromElement';
import { souvenirFields } from '@/lib/souvenir';
import type { EventRegistration } from '@/types/api';

export const SOUVENIR_ROOT_ID = 'souvenir-details';

const BLUE = '#1F5FAD';

/**
 * The client's "Souvenir Personal Information Details" for one registration (A4 portrait). The client
 * sent only the field list, so the page follows the event card's look.
 */
export function SouvenirDetails({ reg, eventTitle }: { reg: EventRegistration; eventTitle: string }) {
  return (
    <div
      id={SOUVENIR_ROOT_ID}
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
      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', height: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
          <img src={logo} alt="" style={{ width: 96, height: 96, objectFit: 'contain', flexShrink: 0 }} />
          <div style={{ flex: 1, textAlign: 'center', color: BLUE, fontWeight: 700, paddingTop: 4 }}>
            <div style={{ fontSize: 18 }}>JAHAPUR SECONDARY SCHOOL ALUMNI ASSOCIATION(JSSAA)</div>
            <div style={{ fontSize: 16, marginTop: 14 }}>{eventTitle}</div>
          </div>
          <div style={{ width: 96, flexShrink: 0 }} />
        </div>

        <div style={{ textAlign: 'center', fontWeight: 700, fontSize: 19, marginTop: 40 }}>
          Souvenir Personal Information Details
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 20, fontSize: 15.5 }}>
          <tbody>
            {souvenirFields(reg).map(({ label, value }) => (
              <tr key={label}>
                <th
                  style={{
                    width: '34%',
                    textAlign: 'left',
                    verticalAlign: 'top',
                    padding: '9px 12px',
                    border: '1px solid #000',
                    fontWeight: 700,
                  }}
                >
                  {label}
                </th>
                <td
                  style={{
                    padding: '9px 12px',
                    border: '1px solid #000',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  }}
                >
                  {value}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ flex: 1 }} />

        <div style={{ textAlign: 'center', color: BLUE, fontWeight: 700, fontSize: 18 }}>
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
      </div>
    </div>
  );
}
