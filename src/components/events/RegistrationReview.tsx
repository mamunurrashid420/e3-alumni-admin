import { useState } from 'react';
import { Check, Send, X } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/api/client';
import { Button } from '@/components/ui/button';
import { RegistrationStatusBadge } from '@/components/events/RegistrationStatusBadge';
import { handleApiError } from '@/lib/errorHandler';
import { formatDateTime } from '@/lib/format';
import type { EventRegistration, ReviewEventRegistrationResponse } from '@/types/api';

type Action = 'approve' | 'reject' | 'message';

interface RegistrationReviewProps {
  registration: EventRegistration;
  onReviewed: (registration: EventRegistration) => void;
}

/** Says what happened to the SMS and email, as an error only when one of them failed. */
function reportDelivery({ message, sms_status: sms, email_status: email }: ReviewEventRegistrationResponse): void {
  const words = { SENT: 'sent', FAILED: 'FAILED', SKIPPED: 'not sent (none to send to)' };
  const parts = [sms && `SMS ${words[sms]}`, email && `email ${words[email]}`].filter(Boolean).join(', ');
  if (sms === 'FAILED' || email === 'FAILED') {
    toast.error(`${parts}. You can send the message again.`);
  } else {
    toast.success(parts ? `${message} ${parts}.` : message);
  }
}

/** Status of one registration with the admin's decision: approve, reject with a reason, or send the message again. */
export function RegistrationReview({ registration, onReviewed }: RegistrationReviewProps) {
  const [asking, setAsking] = useState<Action | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const { status } = registration;

  const run = async (action: Action) => {
    setBusy(true);
    try {
      const response = await apiClient.reviewEventRegistration(
        registration.event_id,
        registration.id,
        action,
        action === 'reject' ? reason.trim() : undefined,
      );
      reportDelivery(response);
      setAsking(null);
      setReason('');
      onReviewed(response.data);
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const questions: Record<Action, string> = {
    approve: 'Approve this registration? The card links go out by SMS and email right away.',
    reject: 'Reject this registration? No message is sent. A member sees the reason on the event page.',
    message: 'Send the approval message with the card links again?',
  };

  return (
    <div className="space-y-3 rounded-lg border bg-muted/40 p-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <RegistrationStatusBadge status={status} />
        {status === 'APPROVED' && (
          <span className="text-muted-foreground">
            SMS: {registration.approval_sms_sent_at ? formatDateTime(registration.approval_sms_sent_at) : 'not sent'} · Email:{' '}
            {registration.approval_email_sent_at ? formatDateTime(registration.approval_email_sent_at) : 'not sent'}
          </span>
        )}
        {status === 'REJECTED' && registration.rejected_reason && (
          <span className="min-w-0 break-words text-muted-foreground">{registration.rejected_reason}</span>
        )}
        {!asking && (
          <div className="ml-auto flex flex-wrap gap-2">
            {status !== 'APPROVED' && (
              <Button size="sm" onClick={() => setAsking('approve')}>
                <Check className="mr-1 h-4 w-4" />
                Approve
              </Button>
            )}
            {status === 'APPROVED' && (
              <Button size="sm" variant="outline" onClick={() => setAsking('message')}>
                <Send className="mr-1 h-4 w-4" />
                Send again
              </Button>
            )}
            {status !== 'REJECTED' && (
              <Button size="sm" variant="outline" onClick={() => setAsking('reject')}>
                <X className="mr-1 h-4 w-4" />
                Reject
              </Button>
            )}
          </div>
        )}
      </div>
      {asking && (
        <div className="space-y-3">
          <p>{questions[asking]}</p>
          {asking === 'reject' && (
            <textarea
              aria-label="Reason for rejecting"
              className="flex min-h-[70px] w-full rounded-md border border-input bg-card px-3 py-2 text-sm"
              placeholder="Reason (optional)"
              maxLength={1000}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          )}
          <div className="flex gap-2">
            <Button size="sm" variant={asking === 'reject' ? 'destructive' : 'default'} disabled={busy} onClick={() => run(asking)}>
              {busy ? 'Please wait...' : { approve: 'Approve and send', reject: 'Reject', message: 'Send again' }[asking]}
            </Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => setAsking(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
