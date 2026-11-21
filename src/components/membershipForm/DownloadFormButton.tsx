import { useState } from 'react';
import { FileDown } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { handleApiError } from '@/lib/errorHandler';
import { downloadApplicationForm, downloadMemberForm } from '@/lib/membershipFormGenerator';

interface DownloadFormButtonProps {
  /** Whose form: a membership application, or a member account (users.id). */
  source: 'application' | 'member';
  id: number;
  size?: 'default' | 'sm';
  /** Icon-only button for table rows. */
  compact?: boolean;
  className?: string;
}

/** Downloads the filled-in membership form (constitution Appendix 04) as a PDF. */
export function DownloadFormButton({ source, id, size = 'sm', compact = false, className }: DownloadFormButtonProps) {
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    setBusy(true);
    try {
      await (source === 'application' ? downloadApplicationForm(id) : downloadMemberForm(id));
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size={size}
      onClick={handleClick}
      disabled={busy}
      className={className}
      title="Download membership form (PDF)"
      aria-label="Download membership form (PDF)"
    >
      <FileDown className="h-4 w-4" />
      {!compact && <span className="ml-1">{busy ? 'Preparing…' : 'Form PDF'}</span>}
      {compact && busy && <span className="ml-1">…</span>}
    </Button>
  );
}
