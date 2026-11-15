import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '@/api/client';
import type { ExecutiveCommitteeEntry } from '@/types/api';
import { handleApiError } from '@/lib/errorHandler';
import { toast } from 'sonner';

/** Executive committee entries of one term, in order. Loads nothing until a term is chosen. */
export function useExecutiveCommittee(termId: number | null) {
  const [items, setItems] = useState<ExecutiveCommitteeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (termId == null) {
      setItems([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.getExecutiveCommittee(termId);
      setItems(response.data);
    } catch (err) {
      const message = handleApiError(err);
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [termId]);

  useEffect(() => {
    load();
  }, [load]);

  return { items, loading, error, refetch: load };
}
