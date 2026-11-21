import type { ApplicantMessage, MessageDeliveryStatus } from '@/types/api';

/** Same limit as the backend (ApplicantMessenger::MAX_NOTE_LENGTH). */
export const MAX_NOTE_LENGTH = 500;

export const textareaClass =
  'flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

export const DELIVERY_LABELS: Record<MessageDeliveryStatus, string> = {
  SENT: 'sent',
  FAILED: 'failed',
  SKIPPED: 'not sent (none given)',
};

/** "SMS sent, email failed" — for toasts after sending. */
export function deliverySummary(message: ApplicantMessage): string {
  return `SMS ${DELIVERY_LABELS[message.sms_status]}, email ${DELIVERY_LABELS[message.email_status]}`;
}

/** True when a channel that could have been used did not go through. */
export function deliveryFailed(message: ApplicantMessage): boolean {
  return message.sms_status === 'FAILED' || message.email_status === 'FAILED';
}
