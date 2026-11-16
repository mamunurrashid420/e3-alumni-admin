/** Subjects pre-filled when a scholarship's exam is switched on (from the client's admit card design). */
export const DEFAULT_EXAM_SUBJECTS: string[] = [
  'Bangla',
  'English',
  'Mathematics',
  'Science & ICT',
  'General Knowledge',
];

/** Instructions pre-filled when a scholarship's exam is switched on, one per line (client's admit card design). */
export const DEFAULT_EXAM_INSTRUCTIONS = [
  'Mandatory: Candidates must bring the admit card and show it to the invigilator(s) on duty.',
  'Stationery: Bring two Black Ballpoint Pens; Pencils are only allowed for geometry and drawing.',
  'Electronics: Mobile phones, calculators, and digital watches are strictly prohibited.',
  'Visibility: Keep your ears completely visible at all times during the examination.',
  'Conduct: Any candidate adopting unfair means will be expelled immediately.',
  'Entry/Exit: Entry is barred 30 minutes after the start; exit is barred 15 minutes before the end.',
  'Gate Closure: The main gate shall be closed at 10:00 AM sharp.',
].join('\n');

/** Roll numbers and certificate serials print zero-padded to 4 digits (wider numbers print as is). */
export function formatRollNumber(n: number): string {
  return String(n).padStart(4, '0');
}

/** "2014-05-01" → "01/05/2014"; empty input gives an empty string. */
export function formatDmy(isoDate: string | null | undefined): string {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.slice(0, 10).split('-');
  return y && m && d ? `${d}/${m}/${y}` : '';
}
