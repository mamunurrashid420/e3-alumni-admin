import { useEffect, useState } from 'react';
import { apiClient } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { handleApiError } from '@/lib/errorHandler';
import type { ScholarshipApplication } from '@/types/api';
import { toast } from 'sonner';

interface MarkWinnerDialogProps {
  application: ScholarshipApplication;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (application: ScholarshipApplication) => void;
}

/** Marks an approved exam application as a scholarship winner, or changes its grade. */
export function MarkWinnerDialog({ application, open, onOpenChange, onSaved }: MarkWinnerDialogProps) {
  const [grade, setGrade] = useState(application.scholarship_grade ?? '');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    apiClient
      .getScholarshipGrades()
      .then(setSuggestions)
      .catch(() => setSuggestions([]));
  }, [open]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const response = await apiClient.markScholarshipWinner(application.id, grade.trim());
      toast.success('Winner saved');
      onSaved(response.data);
      onOpenChange(false);
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{application.scholarship_grade ? 'Change grade' : 'Mark as winner'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <div>
            <Label htmlFor="scholarship_grade">Grade *</Label>
            <Input
              id="scholarship_grade"
              list="scholarship-grade-suggestions"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              placeholder="e.g. Talent Pool, General"
              maxLength={100}
              required
              autoFocus
            />
            <datalist id="scholarship-grade-suggestions">
              {suggestions.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
            <p className="mt-1 text-xs text-muted-foreground">
              Printed on the certificate as “achieving … Scholarship”.
            </p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || grade.trim() === ''}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
