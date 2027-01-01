// alumni-admin and alumni-frontend each keep a copy of this file: change both together.
import { createElement } from 'react';
import { MEMBER_ID_CARD_ROOT_ID, MemberIdCard } from '@/components/idCard/MemberIdCard';
import { renderToPdf } from '@/lib/pdfFromElement';
import type { MemberIdCardData } from '@/types/api';

/** Downloads a member's ID card as a PDF in bank card size: front on page 1, back on page 2. */
export async function downloadMemberIdCard(card: MemberIdCardData): Promise<void> {
  await renderToPdf(createElement(MemberIdCard, { card }), MEMBER_ID_CARD_ROOT_ID, `JSSAA_ID_Card_${card.member_id}.pdf`, 'id-card');
}
