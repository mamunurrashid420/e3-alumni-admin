import { createElement } from 'react';
import { apiClient } from '@/api/client';
import {
  SCHOLARSHIP_CERTIFICATE_ROOT_ID,
  ScholarshipCertificate,
} from '@/components/scholarshipCertificate/ScholarshipCertificate';
import { formatRollNumber } from '@/lib/admitCardDefaults';
import { renderToPdf } from '@/lib/pdfFromElement';
import type { Scholarship, ScholarshipApplication } from '@/types/api';

/** Downloads the scholarship certificate PDF for a winner. */
export async function generateScholarshipCertificate(
  application: ScholarshipApplication,
  scholarship: Scholarship
): Promise<void> {
  if (application.certificate_serial == null || !application.scholarship_grade) {
    throw new Error('Mark this application as a winner first.');
  }

  const signatories = await apiClient.getScholarshipCertificateSignatories(application.id);
  await renderToPdf(
    createElement(ScholarshipCertificate, { application, scholarship, signatories }),
    SCHOLARSHIP_CERTIFICATE_ROOT_ID,
    `JSSAA_Scholarship_Certificate_${formatRollNumber(application.certificate_serial)}.pdf`,
    'landscape'
  );
}
