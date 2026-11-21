import { useEffect, useRef, useState } from 'react';
import type { LeadershipMessage, SiteSettings } from '@/types/api';
import { buildSettingsForm, useSectionSave } from '@/lib/settingsForm';
import { RichTextEditor } from '@/components/RichTextEditor';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { FieldError, SettingsSection, TextSettingField } from './SettingsSection';

type Role = keyof SiteSettings['leadership'];

interface BlockProps {
  role: Role;
  heading: string;
  message: LeadershipMessage;
  onSave: (form: FormData) => Promise<void>;
}

/**
 * One leadership message (President or Secretary General) with its own Save. The settings page keys
 * it by its saved values, so it remounts with fresh state after a save that changed it.
 */
function LeadershipBlock({ role, heading, message, onSave }: BlockProps) {
  const prefix = `leadership.${role}`;
  const [name, setName] = useState(message.name ?? '');
  const [title, setTitle] = useState(message.title ?? '');
  const [closing, setClosing] = useState(message.closing ?? '');
  const [html, setHtml] = useState<string | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { saving, errors, submit } = useSectionSave(onSave);

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const choosePhoto = (file: File | null) => {
    setPhoto(file);
    setRemovePhoto(false);
    setPhotoPreview(file ? URL.createObjectURL(file) : null);
  };

  const handleSubmit = () => {
    submit(
      buildSettingsForm({
        [`${prefix}.name`]: name.trim(),
        [`${prefix}.title`]: title.trim(),
        [`${prefix}.closing`]: closing.trim(),
        // Only send the message when it was edited, so an untouched message is not re-saved.
        [`${prefix}.message_html`]: html ?? undefined,
        [`${prefix}.photo`]: photo ?? undefined,
        [`${prefix}.remove_photo`]: removePhoto ? true : undefined,
      })
    );
  };

  const shownPhoto = photoPreview ?? (removePhoto ? null : message.photo_url);

  return (
    <SettingsSection
      title={heading}
      description="Shown on the public “Messages from the President & Secretary General” page. Leave the message empty to hide this block."
      saving={saving}
      onSubmit={handleSubmit}
      saveLabel={`Save ${heading}`}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <TextSettingField
          id={`${role}-name`}
          label="Name"
          value={name}
          maxLength={120}
          errors={errors[`${prefix}.name`]}
          onChange={setName}
        />
        <TextSettingField
          id={`${role}-title`}
          label="Title"
          value={title}
          maxLength={120}
          errors={errors[`${prefix}.title`]}
          onChange={setTitle}
        />
        <TextSettingField
          id={`${role}-closing`}
          label="Closing line"
          value={closing}
          maxLength={120}
          placeholder="With best wishes,"
          errors={errors[`${prefix}.closing`]}
          onChange={setClosing}
        />
      </div>

      <div>
        <Label>Photo</Label>
        <div className="mt-2 flex flex-wrap items-center gap-4">
          {shownPhoto ? (
            <img src={shownPhoto} alt={`${heading} photo`} className="h-24 w-24 rounded object-cover border" />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded border border-dashed text-xs text-muted-foreground/70">
              No photo
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInputRef}
              id={`${role}-photo`}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => choosePhoto(e.target.files?.[0] ?? null)}
            />
            <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
              {shownPhoto ? 'Replace photo' : 'Upload photo'}
            </Button>
            {shownPhoto && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  choosePhoto(null);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                  setRemovePhoto(Boolean(message.photo_url));
                }}
              >
                Remove photo
              </Button>
            )}
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-1">JPG, PNG or WEBP, up to 5 MB.</p>
        <FieldError messages={errors[`${prefix}.photo`]} />
      </div>

      <div>
        <Label htmlFor={`${role}-message`}>Message</Label>
        <div className="mt-1">
          <RichTextEditor
            id={`${role}-message`}
            value={message.message_html ?? ''}
            onChange={setHtml}
            placeholder="Write the message…"
          />
        </div>
        <FieldError messages={errors[`${prefix}.message_html`]} />
      </div>
    </SettingsSection>
  );
}

interface Props {
  settings: SiteSettings;
  onSave: (form: FormData) => Promise<void>;
}

export function LeadershipSection({ settings, onSave }: Props) {
  const roles: { role: Role; heading: string }[] = [
    { role: 'president', heading: 'President' },
    { role: 'secretary_general', heading: 'Secretary General' },
  ];

  return (
    <div className="space-y-4 lg:space-y-6">
      <h2 className="text-lg font-semibold">Leadership messages</h2>
      {roles.map(({ role, heading }) => (
        <LeadershipBlock
          key={`${role}:${JSON.stringify(settings.leadership[role])}`}
          role={role}
          heading={heading}
          message={settings.leadership[role]}
          onSave={onSave}
        />
      ))}
    </div>
  );
}
