import { formatRollNumber } from '@/lib/admitCardDefaults';
import type { Scholarship, ScholarshipApplication, ScholarshipGender } from '@/types/api';

/** "son of" / "daughter of"; "son/daughter of" when gender is unknown or other. */
export function relationText(gender: ScholarshipGender | null): 'son of' | 'daughter of' | 'son/daughter of' {
  if (gender === 'MALE') return 'son of';
  if (gender === 'FEMALE') return 'daughter of';
  return 'son/daughter of';
}

/** "him" / "her"; "him/her" when gender is unknown or other. */
export function pronounText(gender: ScholarshipGender | null): 'him' | 'her' | 'him/her' {
  if (gender === 'MALE') return 'him';
  if (gender === 'FEMALE') return 'her';
  return 'him/her';
}

const MR_PREFIXES = /^(md|mr|mohammad|mohammed|muhammad)(\.|\s|$)/i;
const MRS_PREFIXES = /^(mst|most|mrs|mosammat|mosammad)(\.|\s|$)/i;

/** Adds "Mr." / "Mrs." unless the name already starts with an honorific such as "Md." or "Mst.". */
export function withHonorific(prefix: 'Mr.' | 'Mrs.', name: string): string {
  const trimmed = name.trim();
  const already = prefix === 'Mr.' ? MR_PREFIXES : MRS_PREFIXES;
  return already.test(trimmed) ? trimmed : `${prefix} ${trimmed}`;
}

/** "0001/2027": roll number and exam year, used for both Registration No. and Reg. No. */
export function registrationNumber(application: ScholarshipApplication, scholarship: Scholarship): string | null {
  if (application.roll_number == null) return null;
  const roll = formatRollNumber(application.roll_number);
  return scholarship.exam_year ? `${roll}/${scholarship.exam_year}` : roll;
}
