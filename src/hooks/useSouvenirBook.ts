import { useEffect, useState } from 'react';
import { apiClient } from '@/api/client';
import { handleApiError } from '@/lib/errorHandler';
import type { SouvenirBookData } from '@/types/api';

export function useSouvenirBook(eventId: number) {
  const [book, setBook] = useState<SouvenirBookData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    apiClient
      .getSouvenirBook(eventId)
      .then((data) => current && setBook(data))
      .catch((err) => current && setError(handleApiError(err)));
    return () => {
      current = false;
    };
  }, [eventId]);

  return { book, error };
}
