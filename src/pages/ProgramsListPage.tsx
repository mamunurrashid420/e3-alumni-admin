import { useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { usePrograms } from '@/hooks/usePrograms';
import { apiClient } from '@/api/client';
import type { Program, ProgramIconKey } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RichTextEditor } from '@/components/RichTextEditor';
import { FieldError } from '@/components/settings/SettingsSection';
import { getValidationErrors, handleApiError } from '@/lib/errorHandler';
import { PROGRAM_ICON_KEYS, PROGRAM_ICONS } from '@/lib/programIcons';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const TITLE_MAX = 60;
const DESCRIPTION_MAX = 200;

interface FormState {
  title: string;
  description: string;
  details: string;
  icon: ProgramIconKey;
  is_visible: boolean;
}

const emptyForm: FormState = { title: '', description: '', details: '', icon: 'graduation-cap', is_visible: true };

function ProgramIcon({ icon, className }: { icon: ProgramIconKey; className?: string }) {
  const entry = PROGRAM_ICONS[icon];
  if (!entry) return null;
  const { Icon } = entry;
  return <Icon className={className} />;
}

export function ProgramsListPage() {
  const { items, setItems, loading, error, refetch } = usePrograms();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Program | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [file, setFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const chooseFile = (next: File | null) => {
    if (filePreview) URL.revokeObjectURL(filePreview);
    setFile(next);
    setFilePreview(next ? URL.createObjectURL(next) : null);
    if (next) setRemovePhoto(false);
  };

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    chooseFile(null);
    setRemovePhoto(false);
    setErrors({});
    setDialogOpen(true);
  };

  const openEdit = (row: Program) => {
    setEditing(row);
    setForm({
      title: row.title,
      description: row.description,
      details: row.details ?? '',
      icon: row.icon,
      is_visible: row.is_visible,
    });
    chooseFile(null);
    setRemovePhoto(false);
    setErrors({});
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrors({});
    const body = new FormData();
    body.append('title', form.title.trim());
    body.append('description', form.description.trim());
    body.append('details', form.details);
    body.append('icon', form.icon);
    body.append('is_visible', form.is_visible ? '1' : '0');
    if (file) body.append('photo', file);
    if (editing && removePhoto && !file) body.append('remove_photo', '1');

    try {
      if (editing) {
        await apiClient.updateProgram(editing.id, body);
        toast.success('Program updated');
      } else {
        await apiClient.createProgram(body);
        toast.success('Program added');
      }
      setDialogOpen(false);
      chooseFile(null);
      refetch();
    } catch (err) {
      setErrors(getValidationErrors(err));
      toast.error(handleApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const toggleVisible = async (row: Program) => {
    setBusyId(row.id);
    const body = new FormData();
    body.append('is_visible', row.is_visible ? '0' : '1');
    try {
      const response = await apiClient.updateProgram(row.id, body);
      setItems((list) => list.map((item) => (item.id === row.id ? response.data : item)));
      toast.success(response.data.is_visible ? 'Program shown on the homepage' : 'Program hidden from the homepage');
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setBusyId(null);
    }
  };

  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const reordered = [...items];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setBusyId(items[index].id);
    try {
      const response = await apiClient.reorderPrograms(reordered.map((item) => item.id));
      setItems(response.data);
    } catch (err) {
      toast.error(handleApiError(err));
      refetch();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (deleteId == null) return;
    setDeleteLoading(true);
    try {
      await apiClient.deleteProgram(deleteId);
      toast.success('Program deleted');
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

  const shownPhoto = filePreview ?? (editing && !removePhoto ? editing.photo_url : null);

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl xl:text-3xl font-bold">Programs</h1>
          <p className="text-sm lg:text-base text-muted-foreground mt-1">The “Our Programs” cards on the homepage, in display order</p>
        </div>
        <Button onClick={openAdd}>Add Program</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Program cards</CardTitle>
          <CardDescription>
            {items.length} program(s), {items.filter((item) => item.is_visible).length} shown on the homepage
          </CardDescription>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No programs yet</div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24">Order</TableHead>
                    <TableHead>Photo</TableHead>
                    <TableHead>Icon</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead className="hidden md:table-cell">Description</TableHead>
                    <TableHead>Visible</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((row, index) => (
                    <TableRow key={row.id} className={cn(!row.is_visible && 'opacity-60')}>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            size="icon"
                            variant="outline"
                            className="h-8 w-8"
                            aria-label={`Move ${row.title} up`}
                            disabled={index === 0 || busyId !== null}
                            onClick={() => move(index, -1)}
                          >
                            <ArrowUp className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="outline"
                            className="h-8 w-8"
                            aria-label={`Move ${row.title} down`}
                            disabled={index === items.length - 1 || busyId !== null}
                            onClick={() => move(index, 1)}
                          >
                            <ArrowDown className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        {row.photo_url ? (
                          <img src={row.photo_url} alt={row.title} className="h-12 w-12 object-cover rounded" />
                        ) : (
                          <span className="text-xs text-muted-foreground/70">Default</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-accent text-primary text-sm">
                          <ProgramIcon icon={row.icon} className="h-5 w-5" />
                        </span>
                      </TableCell>
                      <TableCell className="font-medium">{row.title}</TableCell>
                      <TableCell className="hidden md:table-cell max-w-xs">
                        <span className="line-clamp-2 text-sm text-muted-foreground">{row.description}</span>
                        {row.details && <span className="mt-1 block text-xs font-medium text-primary">+ details page</span>}
                      </TableCell>
                      <TableCell>
                        <input
                          type="checkbox"
                          className="h-4 w-4 accent-blue-600"
                          aria-label={`Show ${row.title} on the homepage`}
                          checked={row.is_visible}
                          disabled={busyId !== null}
                          onChange={() => toggleVisible(row)}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" onClick={() => openEdit(row)}>
                            Edit
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => setDeleteId(row.id)}>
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
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Program' : 'Add Program'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="flex items-baseline justify-between">
                <Label htmlFor="program-title">Title *</Label>
                <span className="text-xs text-muted-foreground">
                  {form.title.length}/{TITLE_MAX}
                </span>
              </div>
              <Input
                id="program-title"
                value={form.title}
                maxLength={TITLE_MAX}
                required
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className="mt-1"
              />
              <FieldError messages={errors.title} />
            </div>
            <div>
              <div className="flex items-baseline justify-between">
                <Label htmlFor="program-description">Description *</Label>
                <span className="text-xs text-muted-foreground">
                  {form.description.length}/{DESCRIPTION_MAX}
                </span>
              </div>
              <textarea
                id="program-description"
                value={form.description}
                maxLength={DESCRIPTION_MAX}
                required
                rows={3}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className="mt-1 flex w-full rounded-md border border-input bg-card px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              />
              <FieldError messages={errors.description} />
            </div>
            <div>
              <Label htmlFor="program-details">Details (shown on the program page)</Label>
              <div className="mt-1">
                <RichTextEditor
                  key={editing?.id ?? 'new'}
                  id="program-details"
                  value={form.details}
                  onChange={(html) => setForm((f) => ({ ...f, details: html }))}
                  placeholder="Write the full program details…"
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Leave empty to show the card without a Read more link.
              </p>
              <FieldError messages={errors.details} />
            </div>
            <div>
              <Label>Icon *</Label>
              <div className="mt-2 grid grid-cols-4 gap-2" role="radiogroup" aria-label="Icon">
                {PROGRAM_ICON_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={form.icon === key}
                    title={PROGRAM_ICONS[key].label}
                    onClick={() => setForm((f) => ({ ...f, icon: key }))}
                    className={cn(
                      'flex flex-col items-center gap-1 rounded-md border px-2 py-2 text-xs hover:bg-muted/60',
                      form.icon === key ? 'border-primary bg-accent text-primary' : 'text-foreground/80'
                    )}
                  >
                    <ProgramIcon icon={key} className="h-5 w-5 text-sm" />
                    <span className="truncate w-full text-center">{PROGRAM_ICONS[key].label}</span>
                  </button>
                ))}
              </div>
              <FieldError messages={errors.icon} />
            </div>
            <div>
              <Label htmlFor="program-photo">Photo</Label>
              <div className="mt-2 flex items-center gap-4">
                {shownPhoto ? (
                  <img src={shownPhoto} alt="Program photo" className="h-20 w-20 rounded object-cover border" />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded border border-dashed text-center text-xs text-muted-foreground/70">
                    Default image
                  </div>
                )}
                <div className="space-y-2">
                  <Input
                    id="program-photo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => chooseFile(e.target.files?.[0] ?? null)}
                  />
                  {editing?.photo_url && !removePhoto && !file && (
                    <Button type="button" size="sm" variant="outline" onClick={() => setRemovePhoto(true)}>
                      Remove photo
                    </Button>
                  )}
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-1">JPG, PNG or WEBP, up to 5 MB. Without a photo the card uses a default image.</p>
              <FieldError messages={errors.photo} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4 accent-blue-600"
                checked={form.is_visible}
                onChange={(e) => setForm((f) => ({ ...f, is_visible: e.target.checked }))}
              />
              Show on the homepage
            </label>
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
            <AlertDialogTitle>Delete program</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this program card? This cannot be undone. To take it off the homepage for now, untick
              “Visible” instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700" disabled={deleteLoading}>
              {deleteLoading ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
