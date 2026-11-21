import { createElement } from 'react';
import { apiClient } from '@/api/client';
import { MEMBERSHIP_FORM_ROOT_ID, MembershipFormPage } from '@/components/membershipForm/MembershipFormPage';
import { renderToPdf } from '@/lib/pdfFromElement';
import type { RegistrationFormData } from '@/types/api';

const safe = (text: string | null): string =>
  (text ?? '')
    .replace(/[^A-Za-z0-9-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);

async function save(form: RegistrationFormData, fallbackName: string): Promise<void> {
  const name = [safe(form.membership_no), safe(form.full_name)].filter(Boolean).join('_') || fallbackName;
  await renderToPdf(
    createElement(MembershipFormPage, { form }),
    MEMBERSHIP_FORM_ROOT_ID,
    `JSSAA_Membership_Form_${name}.pdf`,
  );
}

/** Downloads the filled-in membership form of an application as a PDF. */
export async function downloadApplicationForm(applicationId: number): Promise<void> {
  const form = await apiClient.getApplicationRegistrationForm(applicationId);
  await save(form, `Application_${applicationId}`);
}

/** Downloads a member's membership form (current profile details) as a PDF. */
export async function downloadMemberForm(userId: number): Promise<void> {
  const form = await apiClient.getMemberRegistrationForm(userId);
  await save(form, `Member_${userId}`);
}
