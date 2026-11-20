import { useCallback, useEffect, useRef, useState } from 'react';
import { apiClient } from '@/api/client';
import type { Teacher, TeacherFilters } from '@/types/api';
import { handleApiError } from '@/lib/errorHandler';
import { toast } from 'sonner';

/** Teachers matching the filters. A slower, older response never overwrites a newer one. */
export function useTeachers(filters: TeacherFilters) {
  const [items, setItems] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latestRequest = useRef(0);
  const { status, alive, search } = filters;

  const load = useCallback(async () => {
    const request = ++latestRequest.current;
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.getTeachers({ status, alive, search: search?.trim() || undefined });
      if (request === latestRequest.current) {
        setItems(response.data);
      }
    } catch (err) {
      if (request === latestRequest.current) {
        const errorMessage = handleApiError(err);
        setError(errorMessage);
        toast.error(errorMessage);
      }
    } finally {
      if (request === latestRequest.current) {
        setLoading(false);
      }
    }
  }, [status, alive, search]);

  useEffect(() => {
    load();
  }, [load]);

  return { items, setItems, loading, error, refetch: load };
}
