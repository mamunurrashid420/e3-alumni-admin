import { useState } from 'react';
import { useCommitteeTerms } from '@/hooks/useCommitteeTerms';
import { apiClient } from '@/api/client';
import type { CommitteeTerm } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { formatDate } from '@/lib/format';
import { todayIso } from '@/lib/committeeTerms';
import { handleApiError } from '@/lib/errorHandler';
import { toast } from 'sonner';

const emptyForm = {
  label: '',
  starts_on: '',
  ends_on: '',
  copy_from_term_id: null as number | null,
  copy_executive: true,
  copy_advisory: true,
  copy_sub_committees: true,
};
type FormState = typeof emptyForm;

export function CommitteeTermsListPage() {
  const { terms, loading, error, refetch } = useCommitteeTerms();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CommitteeTerm | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState<CommitteeTerm | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const today = todayIso();

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (term: CommitteeTerm) => {
    setEditing(term);
    setForm({ ...emptyForm, label: term.label, starts_on: term.starts_on, ends_on: term.ends_on });
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const dates = { label: form.label, starts_on: form.starts_on, ends_on: form.ends_on };
      if (editing) {
        await apiClient.updateCommitteeTerm(editing.id, dates);
        toast.success('Term updated');
      } else {
        await apiClient.createCommitteeTerm(
          form.copy_from_term_id
            ? {
                ...dates,
                copy_from_term_id: form.copy_from_term_id,
                copy_executive: form.copy_executive,
                copy_advisory: form.copy_advisory,
                copy_sub_committees: form.copy_sub_committees,
              }
            : dates
        );
        toast.success('Term created');
      }
      setDialogOpen(false);
      refetch();
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await apiClient.deleteCommitteeTerm(deleting.id);
      toast.success('Term deleted');
      setDeleting(null);
      refetch();
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  if (loading && terms.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-4 border-border border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (error && terms.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Error</CardTitle>
          <CardDescription>{error}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => refetch()}>Retry</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl xl:text-3xl font-bold">Committee Terms</h1>
          <p className="text-sm lg:text-base text-muted-foreground mt-1">
            Each term has its own executive committee and advisory body
          </p>
        </div>
        <Button onClick={openAdd}>New Term</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Terms</CardTitle>
          <CardDescription>{terms.length} term(s)</CardDescription>
        </CardHeader>
        <CardContent>
          {terms.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No terms yet</div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Term</TableHead>
                    <TableHead>Starts</TableHead>
                    <TableHead>Ends</TableHead>
                    <TableHead />
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {terms.map((term) => (
                    <TableRow key={term.id}>
                      <TableCell className="font-medium">{term.label}</TableCell>
                      <TableCell>{formatDate(term.starts_on)}</TableCell>
                      <TableCell>{formatDate(term.ends_on)}</TableCell>
                      <TableCell>
                        {term.is_current ? (
                          <Badge>Current</Badge>
                        ) : term.starts_on > today ? (
                          <Badge variant="outline">Upcoming</Badge>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" onClick={() => openEdit(term)}>
                            Edit
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => setDeleting(term)}>
                            Delete
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Term' : 'New Term'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="label">Label *</Label>
              <Input
                id="label"
                placeholder="e.g. 2029–2032"
                value={form.label}
                onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="starts_on">Start date *</Label>
                <Input
                  id="starts_on"
                  type="date"
                  value={form.starts_on}
                  onChange={(e) => setForm((f) => ({ ...f, starts_on: e.target.value }))}
                  required
                />
              </div>
              <div>
                <Label htmlFor="ends_on">End date *</Label>
                <Input
                  id="ends_on"
                  type="date"
                  value={form.ends_on}
                  min={form.starts_on || undefined}
                  onChange={(e) => setForm((f) => ({ ...f, ends_on: e.target.value }))}
                  required
                />
              </div>
            </div>
            {editing && (
              <p className="text-sm text-muted-foreground">
                People who served the whole term move with new dates; others are kept inside them.
              </p>
            )}
            {!editing && terms.length > 0 && (
              <div className="space-y-3 rounded-md border p-3">
                <div>
                  <Label>Copy from</Label>
                  <Select
                    value={form.copy_from_term_id == null ? 'none' : String(form.copy_from_term_id)}
                    onValueChange={(v) =>
                      setForm((f) => ({ ...f, copy_from_term_id: v === 'none' ? null : Number(v) }))
                    }
                  >
                    <SelectTrigger aria-label="Copy from term">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Don't copy</SelectItem>
                      {terms.map((term) => (
                        <SelectItem key={term.id} value={String(term.id)}>
                          {term.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {form.copy_from_term_id != null && (
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={form.copy_executive}
                        onChange={(e) => setForm((f) => ({ ...f, copy_executive: e.target.checked }))}
                      />
                      Executive committee (people serving at the end of that term)
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={form.copy_advisory}
                        onChange={(e) => setForm((f) => ({ ...f, copy_advisory: e.target.checked }))}
                      />
                      Advisory body
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={form.copy_sub_committees}
                        onChange={(e) => setForm((f) => ({ ...f, copy_sub_committees: e.target.checked }))}
                      />
                      Organising committee and sub-committees
                    </label>
                  </div>
                )}
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving...' : editing ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleting != null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete term {deleting?.label}</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes the {deleting?.label} term with its executive committee and advisory body
              entries and their photos. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700"
              disabled={deleteLoading}
            >
              {deleteLoading ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
