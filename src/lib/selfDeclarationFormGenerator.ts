import { createElement } from 'react';
import { apiClient } from '@/api/client';
import {
  SELF_DECLARATION_FORM_ROOT_ID,
  SelfDeclarationFormPage,
} from '@/components/selfDeclaration/SelfDeclarationFormPage';
import { renderToPdf } from '@/lib/pdfFromElement';

const safe = (text: string | null): string =>
  (text ?? '')
    .replace(/[^A-Za-z0-9-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);

/** Downloads a member's self-declaration as a PDF (the same page the member downloads). */
export async function downloadSelfDeclarationForm(id: number): Promise<void> {
  const form = await apiClient.getSelfDeclarationForm(id);
  const name = [safe(form.member_no), safe(form.committee_term)].filter(Boolean).join('_') || `Declaration_${id}`;
  await renderToPdf(
    createElement(SelfDeclarationFormPage, { form }),
    SELF_DECLARATION_FORM_ROOT_ID,
    `JSSAA_Self_Declaration_${name}.pdf`,
  );
}
