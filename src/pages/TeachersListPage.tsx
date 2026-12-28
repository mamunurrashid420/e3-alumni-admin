import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import { useTeachers } from '@/hooks/useTeachers';
import { ExportExcelButton } from '@/components/ExportExcelButton';
import { handleApiError } from '@/lib/errorHandler';
import { cn } from '@/lib/utils';
import { BLOOD_GROUPS, GENDERS, T_SHIRT_SIZES } from '@/lib/constants';
import type { Teacher, TeacherFilters } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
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
import { useRememberedState } from '@/lib/backNavigation';

const textareaClass =
  'flex w-full rounded-md border border-input bg-card px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';
const selectClass =
  'flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

const emptyForm = {
  name: '',
  name_bangla: '',
  post: '',
  class_teacher_of: '',
  department: '',
  highest_educational_degree: '',
  father_name: '',
  mother_name: '',
  gender: '',
  present_address: '',
  permanent_address: '',
  email: '',
  mobile_number: '',
  t_shirt_size: '',
  blood_group: '',
  membership_status: '',
  health_condition: '',
  remarks: '',
};
type FormState = typeof emptyForm;
type TextField = keyof FormState;

const GENDER_LABELS: Record<string, string> = { MALE: 'Male', FEMALE: 'Female', OTHER: 'Other' };

function TextInput({
  id,
  label,
  form,
  onChange,
  type = 'text',
  maxLength = 255,
  required = false,
}: {
  id: TextField;
  label: string;
  form: FormState;
  onChange: (field: TextField) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
  type?: string;
  maxLength?: number;
  required?: boolean;
}) {
  return (
    <div>
      <Label htmlFor={id}>
        {label}
        {required && ' *'}
      </Label>
      <Input id={id} type={type} value={form[id]} onChange={onChange(id)} maxLength={maxLength} required={required} />
    </div>
  );
}

export function TeachersListPage() {
  const [status, setStatus] = useRememberedState<TeacherFilters['status'] | undefined>('status', undefined);
  const [alive, setAlive] = useRememberedState<TeacherFilters['alive'] | undefined>('alive', undefined);
  const [searchInput, setSearchInput] = useRememberedState('searchInput', '');
  const [search, setSearch] = useRememberedState('search', '');
  const { items, loading, error, refetch } = useTeachers({ status, alive, search });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [isCurrent, setIsCurrent] = useState(true);
  const [isDeceased, setIsDeceased] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, setSearch]);

  const filtered = search !== '' || status != null || alive != null;

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setIsCurrent(true);
    setIsDeceased(false);
    setPhotoFile(null);
    setDialogOpen(true);
  };

  const openEdit = (row: Teacher) => {
    setEditing(row);
    const next = { ...emptyForm };
    (Object.keys(emptyForm) as TextField[]).forEach((field) => {
      next[field] = (row[field] as string | null) ?? '';
    });
    setForm(next);
    setIsCurrent(row.is_current);
    setIsDeceased(row.is_deceased);
    setPhotoFile(null);
    setDialogOpen(true);
  };

  const setField =
    (field: TextField) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = new FormData();
    (Object.keys(form) as TextField[]).forEach((field) => body.append(field, form[field].trim()));
    body.append('is_current', isCurrent ? '1' : '0');
    body.append('is_deceased', isDeceased ? '1' : '0');
    if (photoFile) {
      body.append('photo', photoFile);
    }
    setSubmitting(true);
    try {
      if (editing) {
        await apiClient.updateTeacher(editing.id, body);
        toast.success('Teacher updated');
      } else {
        await apiClient.createTeacher(body);
        toast.success('Teacher added');
      }
      setDialogOpen(false);
      refetch();
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const reordered = [...items];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setBusyId(items[index].id);
    try {
      await apiClient.reorderTeachers(reordered.map((item) => item.id));
      // Reload through the hook so a filter changed meanwhile is respected.
      await refetch();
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
      await apiClient.deleteTeacher(deleteId);
      toast.success('Teacher removed');
      setDeleteId(null);
      refetch();
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="text-2xl xl:text-3xl font-bold">Teachers &amp; Staff</h1>
          <p className="text-sm lg:text-base text-muted-foreground mt-1">
            The website shows only photo, name, post, class, department and degree. Everything else stays here.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter by status"
            className={cn(selectClass, 'w-40')}
            value={status ?? ''}
            onChange={(e) => setStatus((e.target.value || undefined) as TeacherFilters['status'])}
          >
            <option value="">All teachers</option>
            <option value="current">Current staff</option>
            <option value="former">Former (retired or late)</option>
          </select>
          <select
            aria-label="Filter by alive or deceased"
            className={cn(selectClass, 'w-36')}
            value={alive ?? ''}
            onChange={(e) => setAlive((e.target.value || undefined) as TeacherFilters['alive'])}
          >
            <option value="">Alive &amp; late</option>
            <option value="alive">Alive</option>
            <option value="deceased">Late (deceased)</option>
          </select>
          <Input
            type="search"
            placeholder="Search name, mobile, department…"
            aria-label="Search teachers"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-56"
          />
          <ExportExcelButton
            endpoint={endpoints.exports.teachers}
            filePrefix="teachers"
            params={{ status, alive, search: search || undefined }}
          />
          <Button onClick={openAdd}>Add Teacher</Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Teachers</CardTitle>
          <CardDescription>
            {items.length} teacher(s)
            {filtered && ' shown — clear the filters and search to change the order'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error ? (
            <div className="text-center py-8 space-y-3">
              <p className="text-red-600">{error}</p>
              <Button onClick={() => refetch()}>Retry</Button>
            </div>
          ) : loading && items.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">Loading…</div>
          ) : items.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">{filtered ? 'No matching teachers' : 'No teachers yet'}</div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24">Order</TableHead>
                    <TableHead className="w-16">Photo</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Post</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Mobile</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((row, index) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            size="icon"
                            variant="outline"
                            className="h-8 w-8"
                            aria-label={`Move ${row.name} up`}
                            disabled={filtered || index === 0 || busyId !== null}
                            onClick={() => move(index, -1)}
                          >
                            <ArrowUp className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="outline"
                            className="h-8 w-8"
                            aria-label={`Move ${row.name} down`}
                            disabled={filtered || index === items.length - 1 || busyId !== null}
                            onClick={() => move(index, 1)}
                          >
                            <ArrowDown className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        {row.photo ? (
                          <img src={row.photo} alt="" className="h-10 w-10 rounded-full object-cover" />
                        ) : (
                          <span className="text-muted-foreground/70">—</span>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">
                        <div>{row.name}</div>
                        {row.name_bangla && <div className="text-xs text-muted-foreground">{row.name_bangla}</div>}
                      </TableCell>
                      <TableCell>{row.post ?? '—'}</TableCell>
                      <TableCell>{row.department ?? '—'}</TableCell>
                      <TableCell>{row.mobile_number ?? '—'}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {row.is_deceased ? (
                            <Badge variant="secondary">Late</Badge>
                          ) : row.is_current ? (
                            <Badge>Current</Badge>
                          ) : (
                            <Badge variant="outline">Former</Badge>
                          )}
                        </div>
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
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Teacher' : 'Add Teacher'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-5">
            <fieldset className="space-y-3">
              <legend className="text-sm font-semibold text-foreground/80">Shown on the website</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <TextInput id="name" label="Name" form={form} onChange={setField} required />
                <TextInput id="name_bangla" label="Name (Bangla)" form={form} onChange={setField} />
                <TextInput id="post" label="Post (e.g. Head Teacher)" form={form} onChange={setField} />
                <TextInput id="class_teacher_of" label="Class teacher of" form={form} onChange={setField} />
                <TextInput id="department" label="Department" form={form} onChange={setField} />
                <TextInput id="highest_educational_degree" label="Highest educational degree" form={form} onChange={setField} />
              </div>
              <div>
                <Label htmlFor="photo">Photo</Label>
                <Input
                  id="photo"
                  type="file"
                  accept="image/jpeg,image/png,image/jpg"
                  onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
                />
                {(editing?.photo || photoFile) && (
                  <img
                    src={photoFile ? URL.createObjectURL(photoFile) : editing?.photo ?? ''}
                    alt="Preview"
                    className="mt-2 h-20 w-20 rounded object-cover"
                  />
                )}
              </div>
              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={isCurrent} onChange={(e) => setIsCurrent(e.target.checked)} />
                  Currently serving
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={isDeceased} onChange={(e) => setIsDeceased(e.target.checked)} />
                  Deceased (shown as “Late” under former teachers)
                </label>
              </div>
            </fieldset>

            <fieldset className="space-y-3">
              <legend className="text-sm font-semibold text-foreground/80">Admin only</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <TextInput id="father_name" label="Father's name" form={form} onChange={setField} />
                <TextInput id="mother_name" label="Mother's name" form={form} onChange={setField} />
                <TextInput id="mobile_number" label="Mobile number" form={form} onChange={setField} maxLength={20} />
                <TextInput id="email" label="Email" type="email" form={form} onChange={setField} />
                <div>
                  <Label htmlFor="gender">Gender</Label>
                  <select id="gender" className={selectClass} value={form.gender} onChange={setField('gender')}>
                    <option value="">—</option>
                    {GENDERS.map((g) => (
                      <option key={g} value={g}>
                        {GENDER_LABELS[g]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="blood_group">Blood group</Label>
                  <select id="blood_group" className={selectClass} value={form.blood_group} onChange={setField('blood_group')}>
                    <option value="">—</option>
                    {BLOOD_GROUPS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="t_shirt_size">T-shirt size</Label>
                  <select id="t_shirt_size" className={selectClass} value={form.t_shirt_size} onChange={setField('t_shirt_size')}>
                    <option value="">—</option>
                    {T_SHIRT_SIZES.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </div>
                <TextInput id="membership_status" label="Membership no. or status" form={form} onChange={setField} />
              </div>
              {(
                [
                  ['present_address', 'Present address', 1000],
                  ['permanent_address', 'Permanent address', 1000],
                  ['health_condition', 'Health condition', 5000],
                  ['remarks', 'Remarks', 5000],
                ] as const
              ).map(([field, label, max]) => (
                <div key={field}>
                  <Label htmlFor={field}>{label}</Label>
                  <textarea
                    id={field}
                    rows={2}
                    className={textareaClass}
                    value={form[field]}
                    onChange={setField(field)}
                    maxLength={max}
                  />
                </div>
              ))}
            </fieldset>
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
            <AlertDialogTitle>Delete teacher</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the teacher and their photo everywhere, including the website. To keep them as a former
              teacher instead, edit them and untick “Currently serving”.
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
