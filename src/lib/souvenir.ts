import type { EventRegistration } from '@/types/api';

/**
 * The client's 8 souvenir fields in their order, with the same account fallbacks as the souvenir Excel
 * (name, email and mobile come from the member's account on old registrations). Blanks print "—".
 */
export function souvenirFields(reg: EventRegistration): { label: string; value: string }[] {
  const fields: [string, string | null | undefined][] = [
    ['Name', reg.name ?? reg.user?.name],
    ["Father's Name", reg.father_name],
    ['SSC Batch', reg.ssc_jsc],
    ['Permanent Address', reg.address],
    ['E-mail', reg.email ?? reg.user?.email],
    ['Mobile number', reg.phone ?? reg.user?.phone],
    ['Occupation', reg.occupation],
    ['Institute / Workplace Name', reg.workplace],
  ];
  return fields.map(([label, value]) => ({ label, value: value?.trim() ? value : '—' }));
}
