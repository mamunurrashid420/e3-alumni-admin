import { useState } from 'react';
import type { SiteSettings } from '@/types/api';
import { buildSettingsForm, useSectionSave } from '@/lib/settingsForm';
import { SettingsSection, TextSettingField } from './SettingsSection';

interface Props {
  settings: SiteSettings;
  onSave: (form: FormData) => Promise<void>;
}

type SocialKey = keyof SiteSettings['social'];

const SOCIAL_FIELDS: { key: SocialKey; label: string; placeholder: string }[] = [
  { key: 'facebook_url', label: 'Facebook', placeholder: 'https://www.facebook.com/...' },
  { key: 'linkedin_url', label: 'LinkedIn', placeholder: 'https://www.linkedin.com/...' },
  { key: 'youtube_url', label: 'YouTube', placeholder: 'https://www.youtube.com/...' },
  { key: 'twitter_url', label: 'Twitter / X', placeholder: 'https://x.com/...' },
];

function toForm(settings: SiteSettings) {
  return {
    sponsor_line: settings.footer.sponsor_line ?? '',
    facebook_url: settings.social.facebook_url ?? '',
    linkedin_url: settings.social.linkedin_url ?? '',
    youtube_url: settings.social.youtube_url ?? '',
    twitter_url: settings.social.twitter_url ?? '',
  };
}

export function FooterSocialSection({ settings, onSave }: Props) {
  const [values, setValues] = useState(() => toForm(settings));
  const { saving, errors, submit } = useSectionSave(onSave);

  const handleSubmit = () => {
    submit(
      buildSettingsForm({
        'footer.sponsor_line': values.sponsor_line.trim(),
        ...Object.fromEntries(SOCIAL_FIELDS.map(({ key }) => [`social.${key}`, values[key].trim()])),
      })
    );
  };

  return (
    <SettingsSection
      title="Footer & social links"
      description="Social icons appear in the footer and on the homepage only for links that are filled in."
      saving={saving}
      onSubmit={handleSubmit}
    >
      <TextSettingField
        id="footer-sponsor-line"
        label="Sponsor line"
        value={values.sponsor_line}
        maxLength={200}
        showCounter
        hint="Shown in the footer of every public page. Leave empty to hide it."
        errors={errors['footer.sponsor_line']}
        onChange={(value) => setValues((v) => ({ ...v, sponsor_line: value }))}
      />
      <div className="grid gap-4 md:grid-cols-2">
        {SOCIAL_FIELDS.map(({ key, label, placeholder }) => (
          <TextSettingField
            key={key}
            id={`social-${key}`}
            type="url"
            label={label}
            value={values[key]}
            maxLength={255}
            placeholder={placeholder}
            errors={errors[`social.${key}`]}
            onChange={(value) => setValues((v) => ({ ...v, [key]: value }))}
          />
        ))}
      </div>
    </SettingsSection>
  );
}
