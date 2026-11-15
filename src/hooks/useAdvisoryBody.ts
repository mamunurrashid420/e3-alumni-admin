import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '@/api/client';
import type { AdvisoryBodyMember } from '@/types/api';
import { handleApiError } from '@/lib/errorHandler';
import { toast } from 'sonner';

/** Advisory body members of one term. Loads nothing until a term is chosen. */
export function useAdvisoryBody(termId: number | null) {
  const [items, setItems] = useState<AdvisoryBodyMember[]>([]);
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
      const response = await apiClient.getAdvisoryBody(termId);
      setItems(response.data);
    } catch (err) {
      const errorMessage = handleApiError(err);
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [termId]);

  useEffect(() => {
    load();
  }, [load]);

  return { items, loading, error, refetch: load };
}
