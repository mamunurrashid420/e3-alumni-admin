import { useState, useEffect, useCallback, useRef } from 'react';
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

  // Number of the latest request: a slower answer for an earlier filter or page is dropped.
  const latestRequest = useRef(0);

  // Raised to load again. A reload asked for by a slow action then uses the page and filter of that moment.
  const [reloads, setReloads] = useState(0);
  const refetch = useCallback(() => setReloads((n) => n + 1), []);

  const loadRegistrations = useCallback(async () => {
    if (eventId == null) return;
    const request = ++latestRequest.current;
    try {
      setLoading(true);
      const response = await apiClient.getEventRegistrations(eventId, {
        page,
        per_page: REGISTRATIONS_PER_PAGE,
        status,
      });
      if (request !== latestRequest.current) return;
      setRegistrations(response.data);
      setPagination(response.meta);
      setStatusCounts(response.status_counts);
    } catch (err) {
      if (request === latestRequest.current) toast.error(handleApiError(err));
    } finally {
      if (request === latestRequest.current) setLoading(false);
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
  }, [eventId, loadRegistrations, reloads]);

  return {
    registrations,
    loading,
    pagination,
    statusCounts,
    refetch,
  };
}
