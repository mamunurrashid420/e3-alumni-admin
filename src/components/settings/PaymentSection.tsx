import { useState } from 'react';
import type { SiteSettings } from '@/types/api';
import { buildSettingsForm, useSectionSave } from '@/lib/settingsForm';
import { ImageSettingField } from './ImageSettingField';
import { SettingsSection, TextSettingField } from './SettingsSection';
import { SettingsChangeLog } from './SettingsChangeLog';

interface Props {
  settings: SiteSettings;
  onSave: (form: FormData) => Promise<void>;
}

type PaymentKey = Exclude<keyof SiteSettings['payment'], 'bkash_qr_url'>;

const FIELDS: { key: PaymentKey; label: string; maxLength: number; hint?: string }[] = [
  { key: 'bkash_number', label: 'bKash number', maxLength: 20, hint: 'Leave empty to stop offering bKash on the payment forms.' },
  { key: 'bank_name', label: 'Bank name', maxLength: 120 },
  { key: 'bank_branch', label: 'Branch', maxLength: 120 },
  { key: 'bank_account_name', label: 'Account name', maxLength: 120 },
  {
    key: 'bank_account_number',
    label: 'Account number',
    maxLength: 120,
    hint: 'Bank transfer is offered only when the bank name and account number are both filled.',
  },
];

function toForm(payment: SiteSettings['payment']): Record<PaymentKey, string> {
  return {
    bkash_number: payment.bkash_number ?? '',
    bank_name: payment.bank_name ?? '',
    bank_branch: payment.bank_branch ?? '',
    bank_account_name: payment.bank_account_name ?? '',
    bank_account_number: payment.bank_account_number ?? '',
  };
}

export function PaymentSection({ settings, onSave }: Props) {
  const [values, setValues] = useState(() => toForm(settings.payment));
  const [qr, setQr] = useState<{ file: File | null; removed: boolean }>({ file: null, removed: false });
  const { saving, errors, submit } = useSectionSave(onSave);

  const handleSubmit = () => {
    submit(
      buildSettingsForm({
        ...Object.fromEntries(FIELDS.map(({ key }) => [`payment.${key}`, values[key].trim()])),
        'payment.bkash_qr': qr.file ?? undefined,
        'payment.remove_bkash_qr': qr.removed ? true : undefined,
      })
    );
  };

  return (
    <SettingsSection
      title="Payment details"
      description="Where applicants send money. Shown on the membership form and the Make Payment page. Every change is logged below."
      saving={saving}
      onSubmit={handleSubmit}
      footer={<SettingsChangeLog prefix="payment." />}
    >
      <div className="grid gap-4 md:grid-cols-2">
        {FIELDS.map(({ key, label, maxLength, hint }) => (
          <TextSettingField
            key={key}
            id={`payment-${key}`}
            label={label}
            value={values[key]}
            maxLength={maxLength}
            hint={hint}
            errors={errors[`payment.${key}`]}
            onChange={(value) => setValues((v) => ({ ...v, [key]: value }))}
          />
        ))}
      </div>
      <ImageSettingField
        id="payment-bkash_qr"
        label="bKash QR code"
        savedUrl={settings.payment.bkash_qr_url}
        file={qr.file}
        removed={qr.removed}
        onChange={setQr}
        hint="Shown beside the bKash number on both payment forms. JPG, PNG or WEBP, up to 5 MB."
        errors={errors['payment.bkash_qr']}
      />
    </SettingsSection>
  );
}
