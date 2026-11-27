import { useState } from 'react';
import { FileDown } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { handleApiError } from '@/lib/errorHandler';
import { downloadSelfDeclarationForm } from '@/lib/selfDeclarationFormGenerator';

interface DownloadDeclarationButtonProps {
  id: number;
  size?: 'default' | 'sm';
  /** Icon-only button for table rows. */
  compact?: boolean;
  className?: string;
}

/** Downloads a member's filled-in self-declaration as a PDF. */
export function DownloadDeclarationButton({ id, size = 'sm', compact = false, className }: DownloadDeclarationButtonProps) {
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    setBusy(true);
    try {
      await downloadSelfDeclarationForm(id);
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
      title="Download self-declaration (PDF)"
      aria-label="Download self-declaration (PDF)"
    >
      <FileDown className="h-4 w-4" />
      {!compact && <span className="ml-1">{busy ? 'Preparing…' : 'PDF'}</span>}
      {compact && busy && <span className="ml-1">…</span>}
    </Button>
  );
}
