import { useState } from 'react';
import { useScholarships } from '@/hooks/useScholarships';
import { apiClient } from '@/api/client';
import type { Scholarship, ScholarshipInput } from '@/types/api';
import { Button } from '@/components/ui/button';
import { ExportExcelButton } from '@/components/ExportExcelButton';
import { endpoints } from '@/api/endpoints';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { handleApiError } from '@/lib/errorHandler';
import { toast } from 'sonner';
import { ExamSettingsFields, type ExamSettings } from '@/components/scholarship/ExamSettingsFields';

const emptyExam = (): ExamSettings => ({
  has_admit_card: false,
  exam_title: '',
  exam_centre: '',
  exam_year: new Date().getFullYear(),
  exam_date: '',
  exam_subjects: [],
  exam_instructions: '',
  results_published_on: '',
  convener_name: '',
  convener_signature_url: null,
  convener_signature_file: null,
  remove_convener_signature: false,
});

const emptyForm = {
  title: '',
  description: '',
  category: '',
  is_active: true,
  sort_order: 0,
};
type FormState = typeof emptyForm;

export function ScholarshipsListPage() {
  const { items, loading, error, refetch } = useScholarships();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Scholarship | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [exam, setExam] = useState<ExamSettings>(emptyExam);
  const [submitting, setSubmitting] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setExam(emptyExam());
    setDialogOpen(true);
  };

  const openEdit = (row: Scholarship) => {
    setEditing(row);
    setForm({
      title: row.title,
      description: row.description ?? '',
      category: row.category ?? '',
      is_active: row.is_active,
      sort_order: row.sort_order,
    });
    setExam({
      has_admit_card: row.has_admit_card,
      exam_title: row.exam_title ?? '',
      exam_centre: row.exam_centre ?? '',
      exam_year: row.exam_year ?? new Date().getFullYear(),
      exam_date: row.exam_date ?? '',
      exam_subjects: row.exam_subjects ?? [],
      exam_instructions: row.exam_instructions ?? '',
      results_published_on: row.results_published_on ?? '',
      convener_name: row.convener_name ?? '',
      convener_signature_url: row.convener_signature ?? null,
      convener_signature_file: null,
      remove_convener_signature: false,
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const subjects = exam.exam_subjects.map((s) => s.trim()).filter(Boolean);
      const payload: ScholarshipInput = {
        title: form.title,
        description: form.description || null,
        category: form.category || null,
        is_active: form.is_active,
        sort_order: form.sort_order,
        has_admit_card: exam.has_admit_card,
        exam_title: exam.exam_title.trim() || null,
        exam_centre: exam.exam_centre.trim() || null,
        exam_year: exam.exam_year || null,
        exam_date: exam.exam_date || null,
        exam_subjects: subjects.length > 0 ? subjects : null,
        exam_instructions: exam.exam_instructions.trim() || null,
        results_published_on: exam.results_published_on || null,
        convener_name: exam.convener_name.trim() || null,
        convener_signature: exam.convener_signature_file ?? undefined,
      };
      if (editing) {
        if (exam.remove_convener_signature) payload.remove_convener_signature = true;
        await apiClient.updateScholarship(editing.id, payload);
        toast.success('Scholarship updated');
      } else {
        await apiClient.createScholarship(payload);
        toast.success('Scholarship added');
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
    if (deleteId == null) return;
    setDeleteLoading(true);
    try {
      await apiClient.deleteScholarship(deleteId);
      toast.success('Scholarship removed');
      setDeleteId(null);
      refetch();
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  if (loading && items.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-4 border-border border-t-blue-600 rounded-full animate-spin" />
          <div className="text-lg">Loading...</div>
        </div>
      </div>
    );
  }

  if (error && items.length === 0) {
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl xl:text-3xl font-bold">Scholarships</h1>
          <p className="text-sm lg:text-base text-muted-foreground mt-1">Manage scholarship types</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ExportExcelButton
            endpoint={endpoints.exports.scholarships}
            filePrefix="scholarships"
          />
          <Button onClick={openAdd}>Add Scholarship</Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Scholarships</CardTitle>
          <CardDescription>{items.length} scholarship(s)</CardDescription>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No scholarships yet</div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>S/L</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Active</TableHead>
                    <TableHead>Exam</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((row, index) => (
                    <TableRow key={row.id}>
                      <TableCell>{row.sort_order ?? index + 1}</TableCell>
                      <TableCell className="font-medium">{row.title}</TableCell>
                      <TableCell>{row.category ?? '—'}</TableCell>
                      <TableCell>{row.is_active ? 'Yes' : 'No'}</TableCell>
                      <TableCell>{row.has_admit_card ? row.exam_year ?? 'Yes' : '—'}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" onClick={() => openEdit(row)}>
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => setDeleteId(row.id)}
                          >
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
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Scholarship' : 'Add Scholarship'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                required
              />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <textarea
                id="description"
                className="flex min-h-[80px] w-full rounded-md border border-input bg-card px-3 py-2 text-sm"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="category">Category</Label>
              <Input
                id="category"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="is_active"
                checked={form.is_active}
                onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
              />
              <Label htmlFor="is_active">Active</Label>
            </div>
            <div>
              <Label htmlFor="sort_order">Sort order</Label>
              <Input
                id="sort_order"
                type="number"
                min={0}
                value={form.sort_order}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    sort_order: parseInt(e.target.value, 10) || 0,
                  }))
                }
              />
            </div>
            <ExamSettingsFields value={exam} onChange={setExam} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving...' : editing ? 'Update' : 'Add'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteId != null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete scholarship</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove this scholarship? Its pending and rejected applications are removed too. This cannot be undone. Scholarships with approved applications can&apos;t be deleted; make them inactive instead.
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
