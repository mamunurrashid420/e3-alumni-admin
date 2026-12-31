import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '@/api/client';
import type { EventRegistration, EventRegistrationStatus, PaginatedResponse } from '@/types/api';
import { handleApiError } from '@/lib/errorHandler';
import { toast } from 'sonner';

const REGISTRATIONS_PER_PAGE = 15;

export function useEventRegistrations(eventId: number | null, page: number = 1, status?: EventRegistrationStatus) {
  const [registrations, setRegistrations] = useState<EventRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] =
    useState<PaginatedResponse<EventRegistration>['meta'] | null>(null);

  const [statusCounts, setStatusCounts] = useState<Record<EventRegistrationStatus, number> | null>(null);

  const loadRegistrations = useCallback(async () => {
    if (eventId == null) return;
    try {
      setLoading(true);
      const response = await apiClient.getEventRegistrations(eventId, {
        page,
        per_page: REGISTRATIONS_PER_PAGE,
        status,
      });
      setRegistrations(response.data);
      setPagination(response.meta);
      setStatusCounts(response.status_counts);
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setLoading(false);
    }
  }, [eventId, page, status]);

  useEffect(() => {
    if (eventId != null) {
      loadRegistrations();
    } else {
      setRegistrations([]);
      setPagination(null);
      setLoading(false);
    }
  }, [eventId, loadRegistrations]);

  return {
    registrations,
    loading,
    pagination,
    statusCounts,
    refetch: loadRegistrations,
  };
}
