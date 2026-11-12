import { useState, useEffect } from 'react';
import { apiClient } from '@/api/client';
import { handleApiError } from '@/lib/errorHandler';
import { toast } from 'sonner';
import type { ApplicationsSummaryResponse } from '@/types/api';

export function useApplicationsSummary() {
  const [summary, setSummary] = useState<ApplicationsSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);
        const data = await apiClient.getApplicationsSummary();
        if (!cancelled) {
          setSummary(data);
        }
      } catch (err) {
        if (!cancelled) {
          const errorMessage = handleApiError(err);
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
  }, []);

  return {
    summary,
    loading,
    error,
  };
}
