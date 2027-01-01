import { useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DEFAULT_EXAM_INSTRUCTIONS, DEFAULT_EXAM_SUBJECTS } from '@/lib/admitCardDefaults';

export interface ExamSettings {
  has_admit_card: boolean;
  exam_title: string;
  exam_centre: string;
  exam_year: number;
  exam_date: string;
  exam_subjects: string[];
  exam_instructions: string;
  results_published_on: string;
  convener_name: string;
  /** Signature already saved, if any. */
  convener_signature_url: string | null;
  /** Newly chosen signature, not saved yet. */
  convener_signature_file: File | null;
  remove_convener_signature: boolean;
}

interface ExamSettingsFieldsProps {
  value: ExamSettings;
  onChange: (v: ExamSettings) => void;
}

/** Exam / admit card section of the scholarship dialog. */
export function ExamSettingsFields({ value, onChange }: ExamSettingsFieldsProps) {
  const set = <K extends keyof ExamSettings>(key: K, v: ExamSettings[K]) => onChange({ ...value, [key]: v });

  const signatureFile = value.convener_signature_file;
  const newSignatureUrl = useMemo(() => (signatureFile ? URL.createObjectURL(signatureFile) : null), [signatureFile]);
  useEffect(() => () => {
    if (newSignatureUrl) URL.revokeObjectURL(newSignatureUrl);
  }, [newSignatureUrl]);
  const signaturePreview =
    newSignatureUrl ?? (value.remove_convener_signature ? null : value.convener_signature_url);

  const toggle = (on: boolean) => {
    onChange({
      ...value,
      has_admit_card: on,
      exam_subjects: on && value.exam_subjects.length === 0 ? [...DEFAULT_EXAM_SUBJECTS] : value.exam_subjects,
      exam_instructions: on && value.exam_instructions.trim() === '' ? DEFAULT_EXAM_INSTRUCTIONS : value.exam_instructions,
    });
  };

  const setSubject = (index: number, text: string) =>
    set('exam_subjects', value.exam_subjects.map((s, i) => (i === index ? text : s)));
  const removeSubject = (index: number) =>
    set('exam_subjects', value.exam_subjects.filter((_, i) => i !== index));
  const moveSubject = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= value.exam_subjects.length) return;
    const next = [...value.exam_subjects];
    [next[index], next[target]] = [next[target], next[index]];
    set('exam_subjects', next);
  };

  return (
    <div className="space-y-4 rounded-md border p-3">
      <div>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="has_admit_card"
            checked={value.has_admit_card}
            onChange={(e) => toggle(e.target.checked)}
          />
          <Label htmlFor="has_admit_card">Has exam / admit card</Label>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">Create a new scholarship for each year&apos;s exam.</p>
      </div>

      {value.has_admit_card && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_8rem]">
            <div>
              <Label htmlFor="exam_title">Exam title *</Label>
              <Input
                id="exam_title"
                value={value.exam_title}
                onChange={(e) => set('exam_title', e.target.value)}
                placeholder="SPECIAL SCHOLARSHIP EXAMINATION-2027"
                required
              />
            </div>
            <div>
              <Label htmlFor="exam_year">Exam year *</Label>
              <Input
                id="exam_year"
                type="number"
                min={2000}
                max={2100}
                value={value.exam_year}
                onChange={(e) => set('exam_year', parseInt(e.target.value, 10) || 0)}
                required
              />
            </div>
          </div>
          <div>
            <Label htmlFor="exam_centre">Exam centre *</Label>
            <Input
              id="exam_centre"
              value={value.exam_centre}
              onChange={(e) => set('exam_centre', e.target.value)}
              placeholder="Jahapur Secondary School, Jahapur, Jahangir Nagar, Babuganj, Barishal"
              required
            />
          </div>
          <div>
            <Label>Subjects *</Label>
            <ol className="mt-1 space-y-2">
              {value.exam_subjects.map((subject, index) => (
                <li key={index} className="flex items-center gap-2">
                  <span className="w-5 text-right text-sm text-muted-foreground">{index + 1}.</span>
                  <Input
                    value={subject}
                    onChange={(e) => setSubject(index, e.target.value)}
                    aria-label={`Subject ${index + 1}`}
                    required
                  />
                  <Button type="button" size="sm" variant="outline" onClick={() => moveSubject(index, -1)} disabled={index === 0} aria-label="Move up">
                    ↑
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => moveSubject(index, 1)}
                    disabled={index === value.exam_subjects.length - 1}
                    aria-label="Move down"
                  >
                    ↓
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => removeSubject(index)} aria-label="Remove subject">
                    ✕
                  </Button>
                </li>
              ))}
            </ol>
            <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => set('exam_subjects', [...value.exam_subjects, ''])}>
              Add subject
            </Button>
          </div>
          <div>
            <Label htmlFor="exam_instructions">Instructions * (one per line; text before the first “:” prints bold)</Label>
            <textarea
              id="exam_instructions"
              rows={7}
              className="flex w-full rounded-md border border-input bg-card px-3 py-2 text-sm"
              value={value.exam_instructions}
              onChange={(e) => set('exam_instructions', e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="convener_name">Convener name</Label>
              <Input
                id="convener_name"
                value={value.convener_name}
                onChange={(e) => set('convener_name', e.target.value)}
                maxLength={255}
              />
            </div>
            <div>
              <Label htmlFor="convener_signature">Convener signature</Label>
              <Input
                id="convener_signature"
                type="file"
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                onChange={(e) =>
                  onChange({
                    ...value,
                    convener_signature_file: e.target.files?.[0] ?? null,
                    remove_convener_signature: false,
                  })
                }
              />
              <p className="mt-1 text-xs text-muted-foreground">
                JPG or PNG, up to 2 MB. A transparent or white background prints best.
              </p>
              {signaturePreview && (
                <div className="mt-2 flex items-center gap-3">
                  <img
                    src={signaturePreview}
                    alt="Convener signature preview"
                    className="h-14 max-w-[200px] rounded border bg-white object-contain p-1"
                  />
                  {!signatureFile && (
                    <Button type="button" size="sm" variant="outline" onClick={() => set('remove_convener_signature', true)}>
                      Remove
                    </Button>
                  )}
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground sm:col-span-2">
              Printed on the admit card and the scholarship certificate. The President and Secretary General come from the Executive Committee page.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="exam_date">Exam date</Label>
              <Input
                id="exam_date"
                type="date"
                value={value.exam_date}
                onChange={(e) => set('exam_date', e.target.value)}
              />
              <p className="mt-1 text-xs text-muted-foreground">Printed on the scholarship certificate.</p>
            </div>
            <div>
              <Label htmlFor="results_published_on">Results published on</Label>
              <Input
                id="results_published_on"
                type="date"
                value={value.results_published_on}
                onChange={(e) => set('results_published_on', e.target.value)}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Winners appear on the public site from this date. Also printed on the certificate.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
