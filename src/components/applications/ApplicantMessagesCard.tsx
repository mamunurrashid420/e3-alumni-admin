import { useCallback, useEffect, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/api/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { handleApiError } from '@/lib/errorHandler';
import { formatDate } from '@/lib/format';
import type { ApplicantMessage, MembershipApplication, MessageDeliveryStatus } from '@/types/api';
import { DELIVERY_LABELS, MAX_NOTE_LENGTH, deliveryFailed, deliverySummary, textareaClass } from './applicantMessages';

function DeliveryBadge({ channel, status }: { channel: string; status: MessageDeliveryStatus }) {
  const variant = status === 'SENT' ? 'default' : status === 'FAILED' ? 'destructive' : 'secondary';
  return (
    <Badge variant={variant} className="font-normal">
      {channel} {DELIVERY_LABELS[status]}
    </Badge>
  );
}

interface ApplicantMessagesCardProps {
  application: MembershipApplication;
  /** Bump to reload (e.g. after a rejection sent a message). */
  refreshKey?: number;
}

/** Messages sent to the applicant by SMS and email, with a form to send a new one. */
export function ApplicantMessagesCard({ application, refreshKey = 0 }: ApplicantMessagesCardProps) {
  const [messages, setMessages] = useState<ApplicantMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setMessages(await apiClient.getApplicationMessages(application.id));
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setLoading(false);
    }
  }, [application.id]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const send = async () => {
    if (!body.trim()) return;
    setSending(true);
    try {
      const message = await apiClient.sendApplicationMessage(application.id, body.trim());
      (deliveryFailed(message) ? toast.warning : toast.success)(`Message saved: ${deliverySummary(message)}`);
      setDialogOpen(false);
      setBody('');
      setMessages((prev) => [message, ...prev]);
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setSending(false);
    }
  };

  const noContact = application.lives_abroad
    ? !application.email
    : !application.email && !application.mobile_number;

  return (
    <Card className="md:col-span-2">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle>Messages to applicant</CardTitle>
          <CardDescription>
            {application.lives_abroad ? (
              <>Lives abroad: sent by email only, to {application.email || 'no email address'}.</>
            ) : (
              <>
                Sent by SMS to {application.mobile_number || 'no mobile number'} and by email to{' '}
                {application.email || 'no email address'}.
              </>
            )}
          </CardDescription>
        </div>
        <Button size="sm" onClick={() => setDialogOpen(true)} disabled={noContact}>
          <MessageSquare className="mr-1 h-4 w-4" />
          Send message
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading messages…</p>
        ) : messages.length === 0 ? (
          <p className="text-sm text-muted-foreground">No messages sent yet.</p>
        ) : (
          <ul className="space-y-3">
            {messages.map((m) => (
              <li key={m.id} className="rounded-md border border-border p-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant={m.kind === 'REJECTION' ? 'destructive' : 'secondary'}>
                    {m.kind === 'REJECTION' ? 'Rejection' : 'Message'}
                  </Badge>
                  <span>{formatDate(m.created_at)}</span>
                  {m.sent_by && <span>by {m.sent_by}</span>}
                  <span className="ml-auto flex gap-1">
                    <DeliveryBadge channel="SMS" status={m.sms_status} />
                    <DeliveryBadge channel="Email" status={m.email_status} />
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm" style={{ color: '#111827' }}>
                  {m.body}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={(next) => !sending && setDialogOpen(next)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Message {application.full_name}</DialogTitle>
            <DialogDescription>
              Ask for missing information or give an update. Sent by SMS and email; the application status does not
              change.
            </DialogDescription>
          </DialogHeader>
          <div>
            <Label htmlFor="applicant-message">Message</Label>
            <textarea
              id="applicant-message"
              rows={4}
              className={`${textareaClass} mt-1`}
              value={body}
              maxLength={MAX_NOTE_LENGTH}
              onChange={(e) => setBody(e.target.value)}
              placeholder="e.g. Please send a clearer copy of your SSC certificate to …"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              {body.length}/{MAX_NOTE_LENGTH}. It starts with “Dear {application.full_name}, About your JSSAA membership
              application:”.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={sending}>
              Cancel
            </Button>
            <Button onClick={send} disabled={sending || !body.trim()}>
              {sending ? 'Sending…' : 'Send'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
