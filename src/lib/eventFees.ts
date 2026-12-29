import type { EventFee, EventFeeInput, EventRegistrationFeeLine } from '@/types/api';

/** Fee list for a new event: the two mandatory rows and the usual participant type. */
export const DEFAULT_EVENT_FEES: EventFeeInput[] = [
  { type: 'member', name: 'Member', amount: '', needs_batch: false },
  { type: 'guest', name: 'Guest', amount: '', needs_batch: false },
  { type: 'extra', name: 'Ex-student', amount: '', needs_batch: true },
];

/** Turn the API fee list into editable rows. */
export function toFeeInputs(fees: EventFee[]): EventFeeInput[] {
  return fees.map((fee) => ({
    id: fee.type === 'extra' ? fee.id : undefined,
    type: fee.type,
    name: fee.name,
    amount: String(fee.amount),
    needs_batch: fee.needs_batch,
  }));
}

/** First problem with the fee list, or null when it can be saved. */
export function feeListError(fees: EventFeeInput[]): string | null {
  for (const fee of fees) {
    const label = fee.type === 'extra' ? fee.name.trim() || 'A new participant type' : fee.name;
    const amount = fee.amount.trim();
    if (amount === '' || Number.isNaN(Number(amount)) || Number(amount) < 0) {
      return `${label}: enter an amount of 0 or more.`;
    }
    if (fee.type === 'extra' && fee.name.trim() === '') {
      return 'Every participant type needs a name.';
    }
  }
  const names = fees.filter((f) => f.type === 'extra').map((f) => f.name.trim().toLowerCase());
  if (new Set(names).size !== names.length) {
    return 'Participant type names must be different.';
  }
  return null;
}

/** Taka amount for display: `৳2,500`, or `৳999.99` when there are poisha. */
export function formatTaka(amount: number): string {
  const whole = Number.isInteger(amount);
  return `৳${amount.toLocaleString('en-IN', {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

/** One-line breakdown of a registration, e.g. `Member ×1, Guest ×2`. */
export function feeBreakdown(lines: EventRegistrationFeeLine[] | undefined): string {
  if (!lines || lines.length === 0) return '—';
  return lines.map((line) => `${line.name} ×${line.count}`).join(', ');
}
