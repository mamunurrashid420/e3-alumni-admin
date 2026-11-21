import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { MAX_NOTE_LENGTH, textareaClass } from './applicantMessages';

export interface RejectOptions {
  reason: string;
  notify: boolean;
}

interface RejectApplicationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  applicantName: string;
  busy: boolean;
  onConfirm: (options: RejectOptions) => void;
}

/** Confirms a rejection, with an optional reason that is sent to the applicant by SMS and email. */
export function RejectApplicationDialog({ open, onOpenChange, applicantName, busy, onConfirm }: RejectApplicationDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent className="sm:max-w-lg">
        {/* Mounted only while open, so the form starts empty each time. */}
        <RejectForm applicantName={applicantName} busy={busy} onCancel={() => onOpenChange(false)} onConfirm={onConfirm} />
      </DialogContent>
    </Dialog>
  );
}

function RejectForm({
  applicantName,
  busy,
  onCancel,
  onConfirm,
}: {
  applicantName: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: (options: RejectOptions) => void;
}) {
  const [reason, setReason] = useState('');
  const [notify, setNotify] = useState(true);

  return (
    <>
      <DialogHeader>
        <DialogTitle>Reject application</DialogTitle>
        <DialogDescription>
          Reject the application from <strong>{applicantName}</strong>? This cannot be undone.
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-0.5" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
          <span>Tell the applicant by SMS and email</span>
        </label>
        {notify && (
          <div>
            <Label htmlFor="reject-reason">Reason (optional, included in the message)</Label>
            <textarea
              id="reject-reason"
              rows={3}
              className={`${textareaClass} mt-1`}
              value={reason}
              maxLength={MAX_NOTE_LENGTH}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. The SSC certificate is not readable. Please apply again with a clear copy."
            />
            <p className="mt-1 text-xs text-muted-foreground">
              {reason.length}/{MAX_NOTE_LENGTH}. The applicant gets: “Your JSSAA membership application has not been
              approved.” followed by the reason, if given.
            </p>
          </div>
        )}
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button variant="destructive" onClick={() => onConfirm({ reason, notify })} disabled={busy}>
          {busy ? 'Rejecting…' : 'Reject'}
        </Button>
      </DialogFooter>
    </>
  );
}
