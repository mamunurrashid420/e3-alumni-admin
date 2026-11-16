import { createElement } from 'react';
import { apiClient } from '@/api/client';
import { ADMIT_CARD_ROOT_ID, AdmitCard } from '@/components/admitCard/AdmitCard';
import { formatRollNumber } from '@/lib/admitCardDefaults';
import { renderToPdf } from '@/lib/pdfFromElement';
import type { Scholarship, ScholarshipApplication } from '@/types/api';

/** Downloads the admit card PDF for an approved exam application. */
export async function generateAdmitCard(application: ScholarshipApplication, scholarship: Scholarship): Promise<void> {
  if (application.roll_number == null) {
    throw new Error('This application has no roll number yet.');
  }

  const photoDataUrl = application.photo ? await apiClient.getScholarshipApplicationPhotoDataUrl(application.id) : null;

  await renderToPdf(
    createElement(AdmitCard, { application, scholarship, photoDataUrl }),
    ADMIT_CARD_ROOT_ID,
    `JSSAA_Admit_Card_${formatRollNumber(application.roll_number)}.pdf`,
  );
}
