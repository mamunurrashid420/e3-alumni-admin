import { formatRollNumber } from '@/lib/admitCardDefaults';
import type { Scholarship, ScholarshipApplication, ScholarshipGender } from '@/types/api';

/** "son of" / "daughter of"; "son / daughter of" when gender is unknown or other. */
export function relationText(gender: ScholarshipGender | null): 'son of' | 'daughter of' | 'son / daughter of' {
  if (gender === 'MALE') return 'son of';
  if (gender === 'FEMALE') return 'daughter of';
  return 'son / daughter of';
}

/** "him" / "her"; "him / her" when gender is unknown or other. */
export function pronounText(gender: ScholarshipGender | null): 'him' | 'her' | 'him / her' {
  if (gender === 'MALE') return 'him';
  if (gender === 'FEMALE') return 'her';
  return 'him / her';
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

/** "Class Seven" from "Seven" or "Class Seven"; null when the class is not known. */
export function classText(classOrGrade: string | null): string | null {
  const text = classOrGrade?.trim();
  if (!text) return null;
  return /^(class|grade)\b/i.test(text) ? text : `Class ${text}`;
}

/**
 * The exam's name as it reads inside a sentence: the title without its year or class, and not in capitals.
 * "SPECIAL SCHOLARSHIP EXAMINATION FOR CLASS SEVEN – 2026" → "Special Scholarship Examination".
 */
export function examNameInText(examTitle: string | null): string {
  const name = (examTitle ?? '')
    .trim()
    .replace(/[\s\-–—,(]*\b(19|20)\d\d\)?$/, '')
    .replace(/\s+for\s+class\b.*$/i, '')
    .trim();
  if (!name) return 'Special Scholarship Examination';
  if (name !== name.toUpperCase()) return name;
  return name
    .toLowerCase()
    .replace(/[a-z]+/g, (word) => {
      if (word === 'jssaa') return 'JSSAA';
      return /^(of|for|and|the|in|by)$/.test(word) ? word : word[0].toUpperCase() + word.slice(1);
    });
}
