import { useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/api/client';
import { Button } from '@/components/ui/button';
import { handleApiError } from '@/lib/errorHandler';

interface ExportExcelButtonProps {
  /** Export endpoint from `endpoints.exports`. */
  endpoint: string;
  /** File name without date or extension, e.g. "members". */
  filePrefix: string;
  /** The list's current filters, so the export matches what is on screen. */
  params?: Record<string, string | number | boolean | undefined>;
  size?: 'default' | 'sm';
  /** Button text; defaults to "Export Excel". */
  label?: string;
}

function today(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function ExportExcelButton({
  endpoint,
  filePrefix,
  params,
  size = 'default',
  label = 'Export Excel',
}: ExportExcelButtonProps) {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      await apiClient.downloadExcel(endpoint, `${filePrefix}-${today()}.xlsx`, params);
      toast.success('Excel file downloaded');
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setExporting(false);
    }
  };

  return (
    <Button variant="outline" size={size} onClick={handleExport} disabled={exporting} className="gap-2">
      <Download className="w-4 h-4" />
      {exporting ? 'Exporting...' : label}
    </Button>
  );
}
