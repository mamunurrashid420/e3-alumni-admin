/** Registration number as printed on the card: the registration id, zero-padded to 4 digits. */
export function formatRegistrationNo(id: number): string {
  return String(id).padStart(4, '0');
}

/** dd/mm/yyyy as the date reads in Dhaka. */
export function formatEventCardDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}
