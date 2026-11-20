import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '@/api/client';
import type { SubCommitteeMember, SubCommitteeSlug } from '@/types/api';
import { handleApiError } from '@/lib/errorHandler';
import { toast } from 'sonner';

/** Members of one committee in one term, filtered by search text. Loads nothing until a term is chosen. */
export function useSubCommittee(committee: SubCommitteeSlug, termId: number | null, search: string) {
  const [items, setItems] = useState<SubCommitteeMember[]>([]);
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
      const response = await apiClient.getSubCommittee(committee, termId, search.trim() || undefined);
      setItems(response.data);
    } catch (err) {
      const errorMessage = handleApiError(err);
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [committee, termId, search]);

  useEffect(() => {
    load();
  }, [load]);

  return { items, setItems, loading, error, refetch: load };
}
