import { createElement } from 'react';
import { apiClient } from '@/api/client';
import { ADMIT_CARD_ROOT_ID, AdmitCard } from '@/components/admitCard/AdmitCard';
import { formatRollNumber } from '@/lib/admitCardDefaults';
import { renderToPdf } from '@/lib/pdfFromElement';

/** Downloads the admit card PDF for an approved exam application. */
export async function generateAdmitCard(applicationId: number): Promise<void> {
  const card = await apiClient.getScholarshipAdmitCard(applicationId);
  await renderToPdf(
    createElement(AdmitCard, { card }),
    ADMIT_CARD_ROOT_ID,
    `JSSAA_Admit_Card_${formatRollNumber(card.roll_number)}.pdf`,
  );
}
