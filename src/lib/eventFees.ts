import type { EventFee, EventFeeInput } from '@/types/api';

/** Fee list for a new event: the two mandatory rows. */
export const DEFAULT_EVENT_FEES: EventFeeInput[] = [
  { type: 'member', name: 'Member', amount: '' },
  { type: 'guest', name: 'Guest', amount: '' },
];

/** Turn the API fee list into editable rows. */
export function toFeeInputs(fees: EventFee[]): EventFeeInput[] {
  return fees.map((fee) => ({
    id: fee.type === 'extra' ? fee.id : undefined,
    type: fee.type,
    name: fee.name,
    amount: String(fee.amount),
  }));
}

/** First problem with the fee list, or null when it can be saved. */
export function feeListError(fees: EventFeeInput[]): string | null {
  for (const fee of fees) {
    const label = fee.type === 'extra' ? fee.name.trim() || 'A new fee row' : fee.name;
    const amount = fee.amount.trim();
    if (amount === '' || Number.isNaN(Number(amount)) || Number(amount) < 0) {
      return `${label}: enter an amount of 0 or more.`;
    }
    if (fee.type === 'extra' && fee.name.trim() === '') {
      return 'Every extra fee row needs a name.';
    }
  }
  const names = fees.filter((f) => f.type === 'extra').map((f) => f.name.trim().toLowerCase());
  if (new Set(names).size !== names.length) {
    return 'Fee row names must be different.';
  }
  return null;
}
