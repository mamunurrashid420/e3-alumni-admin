import { useCallback, useEffect, useRef, useState } from 'react';
import { apiClient } from '@/api/client';
import type { BatchStudentFilters, BatchStudentPage } from '@/types/api';
import { handleApiError } from '@/lib/errorHandler';
import { toast } from 'sonner';

/** One page of the batch-wise student list. A slower, older response never overwrites a newer one. */
export function useBatchStudents(filters: BatchStudentFilters) {
  const [result, setResult] = useState<BatchStudentPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latestRequest = useRef(0);
  const { batch, source, condition, search, page, per_page } = filters;

  const load = useCallback(async () => {
    const request = ++latestRequest.current;
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.getBatchStudents({
        batch,
        source,
        condition,
        search: search?.trim() || undefined,
        page,
        per_page,
      });
      if (request === latestRequest.current) setResult(response);
    } catch (err) {
      if (request === latestRequest.current) {
        const message = handleApiError(err);
        setError(message);
        toast.error(message);
      }
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  }, [batch, source, condition, search, page, per_page]);

  useEffect(() => {
    load();
  }, [load]);

  return { rows: result?.data ?? [], meta: result?.meta ?? null, loading, error, refetch: load };
}
