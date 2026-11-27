import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { apiClient } from '@/api/client';
import type { MembershipApplication, UpdateApplicationPayload } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FilePreview } from '@/components/FilePreview';
import {
  BLOOD_GROUPS,
  GENDERS,
  GENDER_LABELS,
  MEMBERSHIP_TYPES,
  MEMBERSHIP_TYPE_LABELS,
  PAYMENT_YEAR_OPTIONS,
  STUDENTSHIP_PROOF_TYPES,
  STUDENTSHIP_PROOF_TYPE_LABELS,
  T_SHIRT_SIZES,
} from '@/lib/constants';
import { getValidationErrors, handleApiError } from '@/lib/errorHandler';

type TextField = Exclude<keyof UpdateApplicationPayload, 'lives_abroad' | FileField>;
type FileField = 'photo' | 'signature' | 'studentship_proof_file' | 'receipt_file';

const TEXT_FIELDS: TextField[] = [
  'membership_type',
  'full_name',
  'name_bangla',
  'father_name',
  'mother_name',
  'gender',
  'jsc_year',
  'ssc_year',
  'studentship_proof_type',
  'highest_educational_degree',
  'present_address',
  'permanent_address',
  'email',
  'mobile_number',
  'foreign_phone',
  'profession',
  'designation',
  'institute_name',
  't_shirt_size',
  'blood_group',
  'comments',
  'entry_fee',
  'payment_years',
];

function toForm(app: MembershipApplication): Record<TextField, string> {
  const form = {} as Record<TextField, string>;
  for (const field of TEXT_FIELDS) {
    const value = app[field as keyof MembershipApplication];
    form[field] = value === null || value === undefined ? '' : String(value);
  }
  if (app.membership_type === 'LIFETIME') form.payment_years = 'lifetime';
  return form;
}

const textareaClass =
  'mt-1 flex w-full rounded-md border border-input bg-card px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

interface EditApplicationFormProps {
  application: MembershipApplication;
  onSaved: (application: MembershipApplication) => void;
  onCancel: () => void;
}

/** Edits every field of a pending or rejected application, including replacing its uploaded files. */
export function EditApplicationForm({ application, onSaved, onCancel }: EditApplicationFormProps) {
  const [form, setForm] = useState(() => toForm(application));
  const [livesAbroad, setLivesAbroad] = useState(Boolean(application.lives_abroad));
  const [files, setFiles] = useState<Partial<Record<FileField, File>>>({});
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);

  const set = (field: TextField, value: string) => setForm((f) => ({ ...f, [field]: value }));

  const setMembershipType = (value: string) =>
    setForm((f) => ({
      ...f,
      membership_type: value,
      payment_years:
        value === 'LIFETIME' ? 'lifetime' : f.payment_years === 'lifetime' ? '1' : f.payment_years,
    }));

  const handleSave = async () => {
    const payload: UpdateApplicationPayload = { lives_abroad: livesAbroad, ...files };
    for (const field of TEXT_FIELDS) {
      const value = form[field].trim();
      payload[field] = value === '' ? null : value;
    }
    if (!livesAbroad) payload.foreign_phone = null;

    setSaving(true);
    setErrors({});
    try {
      const response = await apiClient.updateApplication(application.id, payload);
      toast.success('Application updated');
      onSaved(response.data);
    } catch (err) {
      setErrors(getValidationErrors(err));
      toast.error(handleApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const error = (field: string) =>
    errors[field]?.[0] ? <p className="mt-1 text-sm text-destructive">{errors[field][0]}</p> : null;

  const text = (field: TextField, label: string, props: { type?: string; wide?: boolean } = {}) => (
    <div className={props.wide ? 'sm:col-span-2' : undefined}>
      <Label htmlFor={`app-${field}`}>{label}</Label>
      <Input
        id={`app-${field}`}
        type={props.type ?? 'text'}
        value={form[field]}
        onChange={(e) => set(field, e.target.value)}
        className="mt-1"
      />
      {error(field)}
    </div>
  );

  const textarea = (field: TextField, label: string) => (
    <div className="sm:col-span-2">
      <Label htmlFor={`app-${field}`}>{label}</Label>
      <textarea
        id={`app-${field}`}
        rows={3}
        value={form[field]}
        onChange={(e) => set(field, e.target.value)}
        className={textareaClass}
      />
      {error(field)}
    </div>
  );

  const select = (
    field: TextField,
    label: string,
    options: Array<[string, string]>,
    onChange: (value: string) => void = (v) => set(field, v)
  ) => (
    <div>
      <Label htmlFor={`app-${field}`}>{label}</Label>
      <Select value={form[field] || undefined} onValueChange={onChange}>
        <SelectTrigger id={`app-${field}`} className="mt-1">
          <SelectValue placeholder="Select" />
        </SelectTrigger>
        <SelectContent>
          {options.map(([value, text]) => (
            <SelectItem key={value} value={value}>
              {text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error(field)}
    </div>
  );

  const file = (field: FileField, label: string, current: string | null, accept: string) => (
    <div>
      <Label htmlFor={`app-${field}`}>{label}</Label>
      {current && !files[field] && (
        <div className="mt-2">
          <FilePreview src={current} alt={label} className="max-w-[10rem]" />
        </div>
      )}
      <Input
        id={`app-${field}`}
        type="file"
        accept={accept}
        onChange={(e) => {
          const picked = e.target.files?.[0];
          setFiles((f) => {
            const next = { ...f };
            if (picked) next[field] = picked;
            else delete next[field];
            return next;
          });
        }}
        className="mt-2"
      />
      <p className="mt-1 text-xs text-muted-foreground">
        {files[field] ? `Will replace with ${files[field]!.name}` : current ? 'Choose a file to replace it' : 'No file uploaded'}
      </p>
      {error(field)}
    </div>
  );

  const section = (title: string, children: ReactNode) => (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</CardContent>
    </Card>
  );

  const isLifetime = form.membership_type === 'LIFETIME';

  return (
    <div className="space-y-4 lg:space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Editing application</CardTitle>
          <CardDescription>
            Changes are saved to the application only. Fees are recalculated from the membership type and
            years.
          </CardDescription>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {section(
          'Personal Information',
          <>
            {text('full_name', 'Full Name')}
            {text('name_bangla', 'Name (Bangla)')}
            {select(
              'gender',
              'Gender',
              GENDERS.map((g) => [g, GENDER_LABELS[g]])
            )}
            {select(
              'blood_group',
              'Blood Group',
              BLOOD_GROUPS.map((b) => [b, b])
            )}
            {text('email', 'Email', { type: 'email' })}
            {text('mobile_number', 'Mobile Number')}
            <div className="sm:col-span-2 flex items-center gap-2">
              <input
                id="app-lives_abroad"
                type="checkbox"
                checked={livesAbroad}
                onChange={(e) => setLivesAbroad(e.target.checked)}
                className="h-4 w-4"
              />
              <Label htmlFor="app-lives_abroad">Lives abroad (email only, no SMS)</Label>
            </div>
            {livesAbroad && text('foreign_phone', 'Foreign Number')}
            {select(
              't_shirt_size',
              'T-Shirt Size',
              T_SHIRT_SIZES.map((s) => [s, s])
            )}
            {textarea('comments', 'Comments / Extra Information')}
            {file('photo', 'Photo', application.photo, 'image/jpeg,image/png')}
            {file('signature', 'Signature', application.signature, 'image/jpeg,image/png')}
          </>
        )}

        {section(
          'Family Information',
          <>
            {text('father_name', "Father's Name")}
            {text('mother_name', "Mother's Name")}
          </>
        )}

        {section(
          'Educational Information',
          <>
            {text('jsc_year', 'JSC Year', { type: 'number' })}
            {text('ssc_year', 'SSC Year', { type: 'number' })}
            {text('highest_educational_degree', 'Highest Educational Degree', { wide: true })}
            {select(
              'studentship_proof_type',
              'Studentship Proof Type',
              STUDENTSHIP_PROOF_TYPES.map((t) => [t, STUDENTSHIP_PROOF_TYPE_LABELS[t]])
            )}
            {file(
              'studentship_proof_file',
              'Studentship Proof File',
              application.studentship_proof_file,
              'image/jpeg,image/png,application/pdf'
            )}
          </>
        )}

        {section(
          'Address Information',
          <>
            {textarea('present_address', 'Present Address')}
            {textarea('permanent_address', 'Permanent Address')}
          </>
        )}

        {section(
          'Professional Information',
          <>
            {text('profession', 'Profession')}
            {text('designation', 'Designation')}
            {text('institute_name', 'Institute Name', { wide: true })}
          </>
        )}

        {section(
          'Membership & Payment',
          <>
            {select(
              'membership_type',
              'Membership Type',
              MEMBERSHIP_TYPES.map((t) => [t, MEMBERSHIP_TYPE_LABELS[t]]),
              setMembershipType
            )}
            {isLifetime ? (
              <div>
                <Label>Payment Years</Label>
                <p className="mt-3 text-sm">Lifetime</p>
              </div>
            ) : (
              select(
                'payment_years',
                'Payment Years',
                [
                  ...PAYMENT_YEAR_OPTIONS,
                  // Keep an unusual stored value selectable instead of showing a blank field.
                  ...(form.payment_years && !PAYMENT_YEAR_OPTIONS.includes(form.payment_years)
                    ? [form.payment_years]
                    : []),
                ].map((y) => [y, `${y} ${y === '1' ? 'Year' : 'Years'}`])
              )
            )}
            {text('entry_fee', 'Entry Fee', { type: 'number' })}
            {file('receipt_file', 'Receipt File', application.receipt_file, 'image/jpeg,image/png,application/pdf')}
          </>
        )}
      </div>

      <div className="sticky bottom-0 flex gap-2 border-t border-border bg-background py-3">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save Changes'}
        </Button>
        <Button variant="outline" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
