import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '@/api/client';
import type { CommitteeTerm } from '@/types/api';
import { handleApiError } from '@/lib/errorHandler';
import { toast } from 'sonner';

/** All committee terms (newest first) plus the current one: the term marked current, else the newest. */
export function useCommitteeTerms() {
  const [terms, setTerms] = useState<CommitteeTerm[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.getCommitteeTerms();
      setTerms(response.data);
    } catch (err) {
      const message = handleApiError(err);
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const currentTerm = terms.find((t) => t.is_current) ?? terms[0] ?? null;

  return { terms, currentTerm, loading, error, refetch: load };
}
