import { createElement } from 'react';
import { SOUVENIR_ROOT_ID, SouvenirDetails } from '@/components/souvenir/SouvenirDetails';
import { formatRegistrationNo } from '@/lib/eventCard';
import { renderToPdf } from '@/lib/pdfFromElement';
import type { EventRegistration } from '@/types/api';

/** Downloads the souvenir details PDF for one registration. */
export async function generateSouvenir(eventId: number, eventTitle: string, reg: EventRegistration): Promise<void> {
  await renderToPdf(
    createElement(SouvenirDetails, { reg, eventTitle }),
    SOUVENIR_ROOT_ID,
    `JSSAA_Souvenir_${eventId}_${formatRegistrationNo(reg.id)}.pdf`,
  );
}
