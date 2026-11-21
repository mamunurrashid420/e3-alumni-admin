import { createElement } from 'react';
import { apiClient } from '@/api/client';
import { EVENT_CARD_ROOT_ID, EventCard } from '@/components/eventCard/EventCard';
import { formatRegistrationNo } from '@/lib/eventCard';
import { renderToPdf } from '@/lib/pdfFromElement';

/** Downloads the event card PDF for one registration. */
export async function generateEventCard(eventId: number, registrationId: number): Promise<void> {
  const card = await apiClient.getEventRegistrationCard(eventId, registrationId);

  await renderToPdf(
    createElement(EventCard, { card }),
    EVENT_CARD_ROOT_ID,
    `JSSAA_Event_Card_${eventId}_${formatRegistrationNo(card.registration_id)}.pdf`,
  );
}
