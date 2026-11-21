import { useEffect, useState } from 'react';
import { apiClient } from '@/api/client';
import type { SettingValue, SiteSettingChange } from '@/types/api';
import { handleApiError } from '@/lib/errorHandler';
import { SETTING_LABELS } from '@/lib/settingsForm';

interface Props {
  /** Key prefix such as `payment.`. */
  prefix: string;
  limit?: number;
}

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatValue(value: SettingValue): string {
  if (value === null || value === '') return '(empty)';
  return String(value);
}

/**
 * "Last changed by …" plus the most recent changes for one settings section. Loads once per mount;
 * the settings page remounts the section (and this log) after its values are saved.
 */
export function SettingsChangeLog({ prefix, limit = 10 }: Props) {
  const [changes, setChanges] = useState<SiteSettingChange[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiClient
      .getSiteSettingChanges(prefix)
      .then((response) => {
        if (!cancelled) {
          setChanges(response.data);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(handleApiError(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [prefix]);

  const latest = changes[0];

  return (
    <div className="mt-6 border-t pt-4">
      <h3 className="text-sm font-semibold">Change history</h3>
      {loading && changes.length === 0 ? (
        <p className="text-sm text-muted-foreground mt-2">Loading...</p>
      ) : error ? (
        <p className="text-sm text-red-600 mt-2">Could not load the change history: {error}</p>
      ) : !latest ? (
        <p className="text-sm text-muted-foreground mt-2">No changes saved yet.</p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground mt-2">
            Last changed by <span className="font-medium">{latest.changed_by?.name ?? 'a deleted user'}</span> on{' '}
            {formatDateTime(latest.created_at)}
          </p>
          <ul className="mt-3 space-y-2">
            {changes.slice(0, limit).map((change) => (
              <li key={change.id} className="text-sm rounded-md bg-muted/60 px-3 py-2">
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="font-medium">{SETTING_LABELS[change.key] ?? change.key}</span>
                  <span className="text-xs text-muted-foreground">
                    {change.changed_by?.name ?? 'a deleted user'} · {formatDateTime(change.created_at)}
                  </span>
                </div>
                <div className="mt-1 break-all">
                  <span className="text-muted-foreground line-through">{formatValue(change.old_value)}</span>
                  <span className="mx-2 text-muted-foreground/70">→</span>
                  <span>{formatValue(change.new_value)}</span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
