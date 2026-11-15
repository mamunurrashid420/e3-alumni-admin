import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '@/api/client';
import type { SiteSettings } from '@/types/api';
import { handleApiError } from '@/lib/errorHandler';

export function useSiteSettings() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.getSiteSettings();
      setSettings(response.data);
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  /** Saves the sent fields; errors (including 422s) are thrown for the section to show. */
  const save = useCallback(async (form: FormData) => {
    const response = await apiClient.updateSiteSettings(form);
    setSettings(response.data);
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { settings, loading, error, save, reload };
}
