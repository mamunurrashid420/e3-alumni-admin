import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { FieldError } from './SettingsSection';

interface ImageSettingFieldProps {
  id: string;
  label: string;
  /** URL of the saved picture, or null when there is none. */
  savedUrl: string | null;
  file: File | null;
  removed: boolean;
  /** A new file, or `removed` when the saved picture should be deleted on save. */
  onChange: (value: { file: File | null; removed: boolean }) => void;
  hint?: string;
  errors?: string[];
}

/** A picture setting: preview, upload or replace, and remove. Nothing changes until the section is saved. */
export function ImageSettingField({ id, label, savedUrl, file, removed, onChange, hint, errors }: ImageSettingFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const choose = (chosen: File | null) => {
    setPreview(chosen ? URL.createObjectURL(chosen) : null);
    onChange({ file: chosen, removed: chosen === null && Boolean(savedUrl) });
  };

  const shown = file ? preview : removed ? null : savedUrl;

  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <div className="mt-2 flex flex-wrap items-center gap-4">
        {shown ? (
          <img src={shown} alt={label} className="h-32 w-32 rounded border bg-white object-contain" />
        ) : (
          <div className="flex h-32 w-32 items-center justify-center rounded border border-dashed text-xs text-muted-foreground/70">
            No picture
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            id={id}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const chosen = e.target.files?.[0];
              if (chosen) choose(chosen);
              e.target.value = '';
            }}
          />
          <Button type="button" variant="outline" onClick={() => inputRef.current?.click()}>
            {shown ? 'Replace' : 'Upload'}
          </Button>
          {shown && (
            <Button type="button" variant="outline" onClick={() => choose(null)}>
              Remove
            </Button>
          )}
        </div>
      </div>
      {hint && <p className="text-xs text-muted-foreground mt-1">{hint}</p>}
      <FieldError messages={errors} />
    </div>
  );
}
