import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Upload } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import { useBatchStudents } from '@/hooks/useBatchStudents';
import { ExportExcelButton } from '@/components/ExportExcelButton';
import { StudentImportDialog } from '@/components/batchStudents/StudentImportDialog';
import { Pagination } from '@/components/ui/pagination';
import { handleApiError } from '@/lib/errorHandler';
import { cn } from '@/lib/utils';
import { BLOOD_GROUPS, GENDERS, T_SHIRT_SIZES } from '@/lib/constants';
import type { BatchRowSource, BatchStudentFilters, BatchStudentRow, ExStudent } from '@/types/api';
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
import { usePageInRange, useRememberedState } from '@/lib/backNavigation';

const PER_PAGE = 50;
const textareaClass =
  'flex w-full rounded-md border border-input bg-card px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';
const selectClass =
  'flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

const SOURCE_LABELS: Record<BatchRowSource, string> = {
  member: 'Member',
  ex_student: 'Ex-student',
  linked: 'Linked to member',
};
const GENDER_LABELS: Record<string, string> = { MALE: 'Male', FEMALE: 'Female', OTHER: 'Other' };

const emptyForm = {
  name: '',
  name_bangla: '',
  ssc_year: '',
  jsc_year: '',
  father_name: '',
  mother_name: '',
  gender: '',
  highest_educational_degree: '',
  present_address: '',
  permanent_address: '',
  email: '',
  mobile_number: '',
  profession: '',
  designation: '',
  institute_name: '',
  t_shirt_size: '',
  blood_group: '',
  health_condition: '',
  remarks: '',
};
type FormState = typeof emptyForm;
type FormField = keyof FormState;
type ChangeHandler = (
  field: FormField
) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;

function TextInput({
  id,
  label,
  form,
  onChange,
  type = 'text',
  required = false,
}: {
  id: FormField;
  label: string;
  form: FormState;
  onChange: ChangeHandler;
  type?: string;
  required?: boolean;
}) {
  return (
    <div>
      <Label htmlFor={id}>
        {label}
        {required && ' *'}
      </Label>
      <Input
        id={id}
        type={type}
        value={form[id]}
        onChange={onChange(id)}
        required={required}
        maxLength={type === 'number' ? undefined : id === 'mobile_number' ? 20 : 255}
        min={type === 'number' ? 1900 : undefined}
        max={type === 'number' ? 2100 : undefined}
      />
    </div>
  );
}

function SelectInput({
  id,
  label,
  form,
  onChange,
  options,
}: {
  id: FormField;
  label: string;
  form: FormState;
  onChange: ChangeHandler;
  options: { value: string; label: string }[];
}) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <select id={id} className={selectClass} value={form[id]} onChange={onChange(id)}>
        <option value="">—</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Years for the batch picker; a failed request is retried twice so the picker is not left empty. */
function loadBatchYears(onLoaded: (years: number[]) => void, attempt = 1) {
  apiClient
    .getBatchStudentYears()
    .then((res) => onLoaded(res.data))
    .catch(() => {
      if (attempt < 3) window.setTimeout(() => loadBatchYears(onLoaded, attempt + 1), 1000 * attempt);
    });
}

export function BatchStudentsListPage() {
  const [batch, setBatch] = useRememberedState<number | undefined>('batch', undefined);
  const [source, setSource] = useRememberedState<BatchRowSource | undefined>('source', undefined);
  const [condition, setCondition] = useRememberedState<BatchStudentFilters['condition'] | undefined>('condition', undefined);
  const [searchInput, setSearchInput] = useRememberedState('searchInput', '');
  const [search, setSearch] = useRememberedState('search', '');
  const [page, setPage] = useRememberedState('page', 1);
  const [years, setYears] = useState<number[]>([]);
  const { rows, meta, loading, error, refetch } = useBatchStudents({
    batch,
    source,
    condition,
    search,
    page,
    per_page: PER_PAGE,
  });
  usePageInRange(page, meta?.last_page, setPage);

  const [importOpen, setImportOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ExStudent | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [isDeceased, setIsDeceased] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [linkTarget, setLinkTarget] = useState<BatchStudentRow | null>(null);
  const [linkMemberId, setLinkMemberId] = useState('');
  const [linking, setLinking] = useState(false);
  const [unlinkTarget, setUnlinkTarget] = useState<BatchStudentRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BatchStudentRow | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => loadBatchYears(setYears), []);

  useEffect(() => {
    // Nothing typed since the last search, e.g. on coming Back: keep the page number.
    if (searchInput.trim() === search) return;
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, search, setSearch, setPage]);

  const refresh = () => {
    refetch();
    loadBatchYears(setYears);
  };

  const setField: ChangeHandler = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const openAdd = () => {
    setEditing(null);
    setForm({ ...emptyForm, ssc_year: batch != null ? String(batch) : '' });
    setIsDeceased(false);
    setPhotoFile(null);
    setDialogOpen(true);
  };

  const openEdit = async (row: BatchStudentRow) => {
    if (row.ex_student_id == null) return;
    try {
      const { data } = await apiClient.getExStudent(row.ex_student_id);
      const next = { ...emptyForm };
      (Object.keys(emptyForm) as FormField[]).forEach((field) => {
        const value = data[field as keyof ExStudent];
        next[field] = value == null ? '' : String(value);
      });
      setEditing(data);
      setForm(next);
      setIsDeceased(data.is_deceased);
      setPhotoFile(null);
      setDialogOpen(true);
    } catch (err) {
      toast.error(handleApiError(err));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.ssc_year.trim() && !form.jsc_year.trim()) {
      toast.error('Enter the SSC year or the JSC year');
      return;
    }
    const body = new FormData();
    (Object.keys(form) as FormField[]).forEach((field) => body.append(field, form[field].trim()));
    body.append('is_deceased', isDeceased ? '1' : '0');
    if (photoFile) body.append('photo', photoFile);
    setSubmitting(true);
    try {
      if (editing) {
        await apiClient.updateExStudent(editing.id, body);
        toast.success('Ex-student updated');
      } else {
        await apiClient.createExStudent(body);
        toast.success('Ex-student added');
      }
      setDialogOpen(false);
      refresh();
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const openLink = (row: BatchStudentRow) => {
    setLinkTarget(row);
    setLinkMemberId(row.possible_match?.member_id ?? '');
  };

  const handleLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (linkTarget?.ex_student_id == null) return;
    setLinking(true);
    try {
      await apiClient.linkExStudent(linkTarget.ex_student_id, linkMemberId.trim());
      toast.success('Linked to the member');
      setLinkTarget(null);
      refresh();
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setLinking(false);
    }
  };

  const handleUnlink = async () => {
    if (unlinkTarget?.ex_student_id == null) return;
    setBusy(true);
    try {
      await apiClient.unlinkExStudent(unlinkTarget.ex_student_id);
      toast.success('Unlinked');
      setUnlinkTarget(null);
      refresh();
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (deleteTarget?.ex_student_id == null) return;
    setBusy(true);
    try {
      await apiClient.deleteExStudent(deleteTarget.ex_student_id);
      toast.success('Ex-student removed');
      setDeleteTarget(null);
      refresh();
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const filtered = batch != null || source != null || condition != null || search !== '';
  const linkedEdit = editing?.linked_member != null;

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <h1 className="text-2xl xl:text-3xl font-bold">Batch-wise Student List</h1>
          <p className="text-sm lg:text-base text-muted-foreground mt-1">
            Every member appears automatically in their batch. Add ex-students who are not members here; health and
            “late” notes on these rows never change a member account.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 xl:justify-end">
          <select
            aria-label="Batch"
            className={cn(selectClass, 'w-36')}
            value={batch ?? ''}
            onChange={(e) => {
              setBatch(e.target.value ? Number(e.target.value) : undefined);
              setPage(1);
            }}
          >
            <option value="">All batches</option>
            {years.map((year) => (
              <option key={year} value={year}>
                Batch {year}
              </option>
            ))}
          </select>
          <select
            aria-label="Source"
            className={cn(selectClass, 'w-52')}
            value={source ?? ''}
            onChange={(e) => {
              setSource((e.target.value || undefined) as BatchRowSource | undefined);
              setPage(1);
            }}
          >
            <option value="">Members &amp; ex-students</option>
            <option value="member">Members only</option>
            <option value="ex_student">Non-members only</option>
            <option value="linked">Linked to a member</option>
          </select>
          <select
            aria-label="Condition"
            className={cn(selectClass, 'w-36')}
            value={condition ?? ''}
            onChange={(e) => {
              setCondition((e.target.value || undefined) as BatchStudentFilters['condition']);
              setPage(1);
            }}
          >
            <option value="">Everyone</option>
            <option value="alive">Alive</option>
            <option value="deceased">Late (deceased)</option>
            <option value="ill">Ill / sickness</option>
          </select>
          <Input
            type="search"
            placeholder="Search name, phone, member ID…"
            aria-label="Search batch list"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-56"
          />
          <ExportExcelButton
            endpoint={endpoints.exports.batchStudents}
            filePrefix="batch-students"
            params={{ batch, source, condition, search: search || undefined }}
          />
          <Button variant="outline" className="gap-2" onClick={() => setImportOpen(true)}>
            <Upload className="h-4 w-4" />
            Upload Excel
          </Button>
          <Button onClick={openAdd}>Add Ex-student</Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{batch != null ? `Batch ${batch}` : 'All batches'}</CardTitle>
          <CardDescription>{meta ? `${meta.total} person(s)` : ' '}</CardDescription>
        </CardHeader>
        <CardContent>
          {error ? (
            <div className="text-center py-8 space-y-3">
              <p className="text-red-600">{error}</p>
              <Button onClick={() => refetch()}>Retry</Button>
            </div>
          ) : loading && rows.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">Loading…</div>
          ) : rows.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">{filtered ? 'No matching people' : 'Nobody yet'}</div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">Photo</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Batch</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Mobile</TableHead>
                    <TableHead>Profession</TableHead>
                    <TableHead>Health / remarks</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.key}>
                      <TableCell>
                        {row.photo ? (
                          <img src={row.photo} alt="" className="h-10 w-10 rounded-full object-cover" />
                        ) : (
                          <span className="text-muted-foreground/70">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{row.name}</div>
                        {row.name_bangla && <div className="text-xs text-muted-foreground">{row.name_bangla}</div>}
                        <div className="flex flex-wrap gap-1 mt-1">
                          {row.member_id && <Badge variant="outline">{row.member_id}</Badge>}
                          {row.is_deceased && <Badge variant="secondary">Late</Badge>}
                          {row.is_disabled && <Badge variant="destructive">Account disabled</Badge>}
                        </div>
                        {row.possible_match && (
                          <div className="mt-1 text-xs text-amber-700">
                            Possible match: {row.possible_match.member_id} {row.possible_match.name} (
                            {row.possible_match.reason})
                          </div>
                        )}
                      </TableCell>
                      <TableCell>{row.batch_year ?? '—'}</TableCell>
                      <TableCell>{SOURCE_LABELS[row.source]}</TableCell>
                      <TableCell>{row.mobile_number ?? '—'}</TableCell>
                      <TableCell>{row.profession ?? '—'}</TableCell>
                      <TableCell className="max-w-[16rem] text-sm">
                        {row.health_condition && <div>{row.health_condition}</div>}
                        {row.remarks && <div className="text-muted-foreground">{row.remarks}</div>}
                        {!row.health_condition && !row.remarks && <span className="text-muted-foreground/70">—</span>}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2 flex-wrap">
                          {row.user_id != null && (
                            <Button size="sm" variant="outline" asChild>
                              <Link to={`/members/${row.user_id}`}>Member</Link>
                            </Button>
                          )}
                          {row.ex_student_id != null && (
                            <Button size="sm" variant="outline" onClick={() => openEdit(row)}>
                              Edit
                            </Button>
                          )}
                          {row.source === 'ex_student' && (
                            <Button size="sm" variant="outline" onClick={() => openLink(row)}>
                              Link
                            </Button>
                          )}
                          {row.source === 'linked' && (
                            <Button size="sm" variant="outline" onClick={() => setUnlinkTarget(row)}>
                              Unlink
                            </Button>
                          )}
                          {row.ex_student_id != null && (
                            <Button size="sm" variant="destructive" onClick={() => setDeleteTarget(row)}>
                              Delete
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          {meta && meta.last_page > 1 && (
            <div className="mt-4">
              <Pagination pagination={meta} onPageChange={setPage} />
            </div>
          )}
        </CardContent>
      </Card>

      <StudentImportDialog open={importOpen} onOpenChange={setImportOpen} onAdded={refresh} />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Ex-student' : 'Add Ex-student'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-5">
            <fieldset className="space-y-3">
              <legend className="text-sm font-semibold text-foreground/80">Health and notes</legend>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={isDeceased} onChange={(e) => setIsDeceased(e.target.checked)} />
                Deceased (shown as “Late”)
              </label>
              <div>
                <Label htmlFor="health_condition">Health condition</Label>
                <textarea
                  id="health_condition"
                  rows={2}
                  className={textareaClass}
                  value={form.health_condition}
                  onChange={setField('health_condition')}
                  maxLength={5000}
                />
              </div>
              <div>
                <Label htmlFor="remarks">Remarks</Label>
                <textarea
                  id="remarks"
                  rows={2}
                  className={textareaClass}
                  value={form.remarks}
                  onChange={setField('remarks')}
                  maxLength={5000}
                />
              </div>
            </fieldset>

            <fieldset className="space-y-3">
              <legend className="text-sm font-semibold text-foreground/80">Personal details</legend>
              {linkedEdit && (
                <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">
                  Linked to member {editing?.linked_member?.member_id} ({editing?.linked_member?.name}). The list shows
                  the member’s own profile; these typed details are kept but hidden until you unlink.
                </p>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <TextInput id="name" label="Name" form={form} onChange={setField} required />
                <TextInput id="name_bangla" label="Name (Bangla)" form={form} onChange={setField} />
                <TextInput id="ssc_year" label="SSC year" type="number" form={form} onChange={setField} />
                <TextInput id="jsc_year" label="JSC year (if no SSC)" type="number" form={form} onChange={setField} />
                <TextInput id="father_name" label="Father's name" form={form} onChange={setField} />
                <TextInput id="mother_name" label="Mother's name" form={form} onChange={setField} />
                <TextInput id="mobile_number" label="Mobile number" form={form} onChange={setField} />
                <TextInput id="email" label="Email" type="email" form={form} onChange={setField} />
                <SelectInput
                  id="gender"
                  label="Gender"
                  form={form}
                  onChange={setField}
                  options={GENDERS.map((g) => ({ value: g, label: GENDER_LABELS[g] }))}
                />
                <SelectInput
                  id="blood_group"
                  label="Blood group"
                  form={form}
                  onChange={setField}
                  options={BLOOD_GROUPS.map((g) => ({ value: g, label: g }))}
                />
                <SelectInput
                  id="t_shirt_size"
                  label="T-shirt size"
                  form={form}
                  onChange={setField}
                  options={T_SHIRT_SIZES.map((s) => ({ value: s, label: s }))}
                />
                <TextInput id="highest_educational_degree" label="Highest educational degree" form={form} onChange={setField} />
                <TextInput id="profession" label="Profession" form={form} onChange={setField} />
                <TextInput id="designation" label="Designation" form={form} onChange={setField} />
                <TextInput id="institute_name" label="Institute / workplace" form={form} onChange={setField} />
              </div>
              {(
                [
                  ['present_address', 'Present address'],
                  ['permanent_address', 'Permanent address'],
                ] as const
              ).map(([field, label]) => (
                <div key={field}>
                  <Label htmlFor={field}>{label}</Label>
                  <textarea
                    id={field}
                    rows={2}
                    className={textareaClass}
                    value={form[field]}
                    onChange={setField(field)}
                    maxLength={1000}
                  />
                </div>
              ))}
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

      <Dialog open={linkTarget != null} onOpenChange={(open) => !open && setLinkTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Link {linkTarget?.name} to a member</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleLink} className="space-y-4">
            <p className="text-sm text-muted-foreground">
              The list will show the member’s own profile instead of the typed details, and the member will not be
              listed twice. Health, “late” and remarks stay on this row. The member account is not changed.
            </p>
            <div>
              <Label htmlFor="link_member_id">Member ID</Label>
              <Input
                id="link_member_id"
                value={linkMemberId}
                onChange={(e) => setLinkMemberId(e.target.value)}
                placeholder="e.g. G-2005-0001"
                required
                maxLength={50}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setLinkTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={linking}>
                {linking ? 'Linking...' : 'Link'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={unlinkTarget != null} onOpenChange={(open) => !open && setUnlinkTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Unlink from member</AlertDialogTitle>
            <AlertDialogDescription>
              The row shows its typed details again and {unlinkTarget?.name} gets their own member row back.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleUnlink} disabled={busy}>
              Unlink
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteTarget != null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete ex-student</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.source === 'linked'
                ? 'This deletes the ex-student row with its health notes and remarks. The member account is not touched and reappears as a member row.'
                : 'This deletes the ex-student row and its photo. This cannot be undone.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700" disabled={busy}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
