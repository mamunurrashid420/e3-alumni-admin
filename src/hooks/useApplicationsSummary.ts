import { useState, useEffect } from 'react';
import { apiClient } from '@/api/client';
import { handleApiError } from '@/lib/errorHandler';
import { toast } from 'sonner';
import type { ApplicationsSummaryResponse } from '@/types/api';

export function useApplicationsSummary(year?: number) {
  const [summary, setSummary] = useState<ApplicationsSummaryResponse | null>(null);
  const [years, setYears] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);
        const data = await apiClient.getApplicationsSummary(year);
        if (!cancelled) {
          setSummary(data);
          setYears(data.years ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          const errorMessage = handleApiError(err);
          setSummary(null);
          setError(errorMessage);
          toast.error(errorMessage);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [year]);

  return {
    summary,
    years,
    loading,
    error,
  };
}
