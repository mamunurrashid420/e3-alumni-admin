import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface SettingsSectionProps {
  title: string;
  description?: string;
  saving: boolean;
  onSubmit: () => void;
  children: ReactNode;
  footer?: ReactNode;
  saveLabel?: string;
}

/** A settings card with its own Save button, so one section's mistake never blocks another. */
export function SettingsSection({ title, description, saving, onSubmit, children, footer, saveLabel = 'Save' }: SettingsSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          {children}
          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : saveLabel}
            </Button>
          </div>
        </form>
        {footer}
      </CardContent>
    </Card>
  );
}

export function FieldError({ messages }: { messages?: string[] }) {
  if (!messages || messages.length === 0) return null;
  return <p className="text-sm text-red-600 mt-1">{messages[0]}</p>;
}

interface TextSettingFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  errors?: string[];
  maxLength?: number;
  type?: 'text' | 'url';
  placeholder?: string;
  showCounter?: boolean;
  hint?: string;
}

export function TextSettingField({
  id,
  label,
  value,
  onChange,
  errors,
  maxLength,
  type = 'text',
  placeholder,
  showCounter = false,
  hint,
}: TextSettingFieldProps) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <Label htmlFor={id}>{label}</Label>
        {showCounter && maxLength && (
          <span className={`text-xs ${value.length > maxLength ? 'text-red-600' : 'text-muted-foreground'}`}>
            {value.length}/{maxLength}
          </span>
        )}
      </div>
      <Input
        id={id}
        type={type}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={errors && errors.length > 0 ? true : undefined}
        className="mt-1"
      />
      {hint && <p className="text-xs text-muted-foreground mt-1">{hint}</p>}
      <FieldError messages={errors} />
    </div>
  );
}
