import { useState } from 'react';
import { toast } from 'sonner';
import { getValidationErrors, handleApiError } from '@/lib/errorHandler';

/** `payment.bkash_number` → `payment[bkash_number]` (the multipart field name Laravel reads as nested input). */
export function settingFieldName(key: string): string {
  const [first, ...rest] = key.split('.');
  return first + rest.map((part) => `[${part}]`).join('');
}

/**
 * Builds the multipart body for a settings save. Strings are sent as-is (an empty string clears the
 * setting), files are attached, and `undefined` values are left out so they stay unchanged.
 */
export function buildSettingsForm(values: Record<string, string | number | boolean | File | null | undefined>): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) continue;
    if (value instanceof File) {
      form.append(settingFieldName(key), value);
    } else if (typeof value === 'boolean') {
      form.append(settingFieldName(key), value ? '1' : '0');
    } else {
      form.append(settingFieldName(key), value === null ? '' : String(value));
    }
  }
  return form;
}

/** Human labels for setting keys, used in the change log. */
export const SETTING_LABELS: Record<string, string> = {
  'leadership.president.name': 'President name',
  'leadership.president.title': 'President title',
  'leadership.president.closing': 'President closing line',
  'leadership.president.message_html': 'President message',
  'leadership.president.photo': 'President photo',
  'leadership.secretary_general.name': 'Secretary General name',
  'leadership.secretary_general.title': 'Secretary General title',
  'leadership.secretary_general.closing': 'Secretary General closing line',
  'leadership.secretary_general.message_html': 'Secretary General message',
  'leadership.secretary_general.photo': 'Secretary General photo',
  'notice_ticker.speed': 'Notice ticker speed',
  'payment.bkash_number': 'bKash number',
  'payment.bkash_qr': 'bKash QR code',
  'payment.bank_name': 'Bank name',
  'payment.bank_branch': 'Bank branch',
  'payment.bank_account_name': 'Account name',
  'payment.bank_account_number': 'Account number',
  'footer.sponsor_line': 'Sponsor line',
  'social.facebook_url': 'Facebook link',
  'social.linkedin_url': 'LinkedIn link',
  'social.youtube_url': 'YouTube link',
  'social.twitter_url': 'Twitter / X link',
};

/**
 * Save state for one settings section: runs the save, toasts the result and keeps 422 errors by
 * their dotted key (e.g. `payment.bkash_number`) so each field can show its own message.
 */
export function useSectionSave(onSave: (form: FormData) => Promise<void>) {
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  const submit = async (form: FormData): Promise<boolean> => {
    setSaving(true);
    setErrors({});
    try {
      await onSave(form);
      toast.success('Saved');
      return true;
    } catch (err) {
      setErrors(getValidationErrors(err));
      toast.error(handleApiError(err));
      return false;
    } finally {
      setSaving(false);
    }
  };

  return { saving, errors, setErrors, submit };
}
