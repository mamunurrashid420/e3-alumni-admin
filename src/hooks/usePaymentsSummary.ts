import { useState, useEffect } from 'react';
import { apiClient } from '@/api/client';
import { handleApiError } from '@/lib/errorHandler';
import { toast } from 'sonner';

export function usePaymentsSummary(year?: number) {
  const [totalApprovedAmount, setTotalApprovedAmount] = useState<string | null>(null);
  const [years, setYears] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);
        const data = await apiClient.getPaymentsSummary(year);
        if (!cancelled) {
          setTotalApprovedAmount(data.total_approved_amount);
          setYears(data.years ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          const errorMessage = handleApiError(err);
          setTotalApprovedAmount(null);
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
  }, [year]);

  return {
    totalApprovedAmount,
    years,
    loading,
    error,
  };
}
