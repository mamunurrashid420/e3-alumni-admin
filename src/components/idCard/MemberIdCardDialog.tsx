import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/api/client';
import { MemberIdCardBack, MemberIdCardFront } from '@/components/idCard/MemberIdCard';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { handleApiError } from '@/lib/errorHandler';
import { downloadMemberIdCard } from '@/lib/memberIdCardPdf';
import type { MemberIdCardData } from '@/types/api';

interface MemberIdCardDialogProps {
  memberId: number;
  onClose: () => void;
}

/** A member's ID card for the admin: download it, or replace its QR code after a lost card. */
export function MemberIdCardDialog({ memberId, onClose }: MemberIdCardDialogProps) {
  const [card, setCard] = useState<MemberIdCardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    apiClient
      .getMemberIdCard(memberId)
      .then((data) => !cancelled && setCard(data))
      .catch((err) => !cancelled && setError(handleApiError(err)));
    return () => {
      cancelled = true;
    };
  }, [memberId]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const replaceCode = () =>
    run(async () => {
      setCard(await apiClient.replaceMemberIdCardCode(memberId));
      setAsking(false);
      toast.success('New QR code made. Download the new card.');
    });

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="mx-0 max-h-[90vh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Member ID card</DialogTitle>
          <DialogDescription>
            Bank card size, front and back. Anyone who scans the QR sees whether the membership is valid, never the phone,
            address or email.
          </DialogDescription>
        </DialogHeader>

        {error && <p className="py-6 text-center text-red-600">{error}</p>}
        {!card && !error && <p className="py-6 text-center text-muted-foreground">Loading…</p>}

        {card && (
          <>
            {card.status !== 'VALID' && (
              <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
                {card.status === 'EXPIRED' ? 'This membership has expired' : 'This member is disabled'}, so a scan shows “Not
                valid”.
              </p>
            )}
            {!card.photo && (
              <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
                The card needs a photo. Add one with Edit profile first.
              </p>
            )}
            <div className="flex flex-wrap justify-center gap-4">
              {[MemberIdCardFront, MemberIdCardBack].map((Side, index) => (
                <div key={index} className="max-w-full overflow-hidden rounded-lg border shadow">
                  <Side card={card} />
                </div>
              ))}
            </div>
            {asking ? (
              <div className="space-y-3 rounded-lg border bg-muted/40 p-4 text-sm">
                <p>Make a new QR code? Every card this member has now will show “Not valid” when scanned.</p>
                <div className="flex gap-2">
                  <Button size="sm" variant="destructive" disabled={busy} onClick={replaceCode}>
                    {busy ? 'Please wait...' : 'Make new code'}
                  </Button>
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => setAsking(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <DialogFooter className="gap-2 sm:space-x-0">
                <Button variant="outline" disabled={busy} onClick={() => setAsking(true)}>
                  Card lost: new QR code
                </Button>
                <Button className="gap-2" disabled={busy || !card.photo} onClick={() => run(() => downloadMemberIdCard(card))}>
                  <Download className="h-4 w-4" />
                  {busy ? 'Preparing...' : 'Download ID card'}
                </Button>
              </DialogFooter>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
