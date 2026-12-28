import { useEffect, useState } from 'react';
import { useCommitteeTerms } from '@/hooks/useCommitteeTerms';
import { useExecutiveCommittee } from '@/hooks/useExecutiveCommittee';
import { apiClient } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import type { CommitteeTerm, ExecutiveCommitteeEntry, Member, MemberType } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ExportExcelButton } from '@/components/ExportExcelButton';
import { TermSelect } from '@/components/TermSelect';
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
import { SIGNATORY_POSTS, hasEnded } from '@/lib/committeeTerms';
import { getValidationErrors, handleApiError } from '@/lib/errorHandler';
import { toast } from 'sonner';
import { useRememberedState } from '@/lib/backNavigation';

interface LinkedAccount {
  id: number;
  name: string;
  member_id: string | null;
}

interface FormState {
  account: LinkedAccount | null;
  name: string;
  profession: string;
  institute: string;
  member_type_id: number | null;
  served_from: string;
  served_to: string;
  show_in_archive: boolean;
  sort_order: string;
}

function emptyForm(term: CommitteeTerm | null): FormState {
  return {
    account: null,
    name: '',
    profession: '',
    institute: '',
    member_type_id: null,
    served_from: term?.starts_on ?? '',
    served_to: term?.ends_on ?? '',
    show_in_archive: true,
    sort_order: '',
  };
}

export function ExecutiveCommitteeListPage() {
  const { terms, currentTerm, loading: termsLoading } = useCommitteeTerms();
  const [pickedTermId, setPickedTermId] = useRememberedState<number | null>('pickedTermId', null);
  const termId = pickedTermId ?? currentTerm?.id ?? null;
  const term = terms.find((t) => t.id === termId) ?? null;
  const { items, loading, error, refetch } = useExecutiveCommittee(termId);

  const [memberTypes, setMemberTypes] = useState<MemberType[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ExecutiveCommitteeEntry | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm(null));
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const [removeSignature, setRemoveSignature] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState<ExecutiveCommitteeEntry | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState<Member[]>([]);

  useEffect(() => {
    apiClient
      .getMemberTypes()
      .then((res) => setMemberTypes(res.data))
      .catch((err) => toast.error(handleApiError(err)));
  }, []);

  useEffect(() => {
    const query = search.trim();
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }
    let stale = false;
    const timer = setTimeout(() => {
      apiClient
        .getMembers(query, undefined, 1, 10)
        .then((res) => {
          if (!stale) setSearchResults(res.data);
        })
        .catch(() => {
          if (!stale) setSearchResults([]);
        });
    }, 400);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [search]);

  const selectedPost = memberTypes.find((t) => t.id === form.member_type_id) ?? null;
  const isSignatoryPost = selectedPost != null && SIGNATORY_POSTS.includes(selectedPost.name);
  const replacedMidTerm = term != null && form.served_to !== '' && form.served_to < term.ends_on;

  const resetFiles = () => {
    setPhotoFile(null);
    setRemovePhoto(false);
    setSignatureFile(null);
    setRemoveSignature(false);
    setFieldErrors({});
    setSearch('');
    setSearchResults([]);
  };

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm(term));
    resetFiles();
    setDialogOpen(true);
  };

  const openEdit = (row: ExecutiveCommitteeEntry) => {
    setEditing(row);
    setForm({
      account: row.user_id
        ? { id: row.user_id, name: row.typed_name ? 'Linked account' : row.name ?? '', member_id: row.member_id }
        : null,
      name: row.typed_name ?? '',
      profession: row.typed_profession ?? '',
      institute: row.typed_institute ?? '',
      member_type_id: row.post?.id ?? null,
      served_from: row.served_from,
      served_to: row.served_to,
      show_in_archive: row.show_in_archive,
      sort_order: String(row.sort_order),
    });
    resetFiles();
    setDialogOpen(true);
  };

  const buildFormData = (): FormData => {
    const data = new FormData();
    if (!editing && termId != null) {
      data.append('committee_term_id', String(termId));
    }
    data.append('user_id', form.account ? String(form.account.id) : '');
    data.append('name', form.name.trim());
    data.append('profession', form.profession.trim());
    data.append('institute', form.institute.trim());
    if (form.member_type_id != null) data.append('member_type_id', String(form.member_type_id));
    if (form.served_from) data.append('served_from', form.served_from);
    if (form.served_to) data.append('served_to', form.served_to);
    data.append('show_in_archive', replacedMidTerm ? (form.show_in_archive ? '1' : '0') : '1');
    if (form.sort_order !== '') data.append('sort_order', form.sort_order);
    if (photoFile) data.append('photo', photoFile);
    if (editing && removePhoto && !photoFile) data.append('remove_photo', '1');
    if (isSignatoryPost && signatureFile) data.append('signature', signatureFile);
    if (editing && removeSignature && !signatureFile) data.append('remove_signature', '1');
    return data;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.member_type_id == null) {
      setFieldErrors({ member_type_id: ['Choose a post.'] });
      return;
    }
    setSubmitting(true);
    setFieldErrors({});
    try {
      if (editing) {
        await apiClient.updateExecutiveCommitteeMember(editing.id, buildFormData());
        toast.success('Entry updated');
      } else {
        await apiClient.createExecutiveCommitteeMember(buildFormData());
        toast.success('Entry added');
      }
      setDialogOpen(false);
      refetch();
    } catch (err) {
      setFieldErrors(getValidationErrors(err));
      toast.error(handleApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await apiClient.deleteExecutiveCommitteeMember(deleting.id);
      toast.success('Entry removed');
      setDeleting(null);
      refetch();
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  const fieldError = (key: string) =>
    fieldErrors[key]?.[0] ? <p className="text-sm text-red-600 mt-1">{fieldErrors[key][0]}</p> : null;

  if ((termsLoading || loading) && items.length === 0 && !error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-4 border-border border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl xl:text-3xl font-bold">Executive Committee</h1>
          <p className="text-sm lg:text-base text-muted-foreground mt-1">
            Members of each term's executive committee, in display order
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <TermSelect terms={terms} value={termId} onChange={setPickedTermId} />
          <ExportExcelButton
            endpoint={endpoints.exports.executiveCommittee}
            filePrefix="executive-committee"
            params={{ term: termId ?? undefined }}
          />
          <Button onClick={openAdd} disabled={termId == null}>
            Add Member
          </Button>
        </div>
      </div>

      {terms.length === 0 && (
        <Card>
          <CardContent className="py-6 text-muted-foreground">
            Create a committee term first (Committee Terms page).
          </CardContent>
        </Card>
      )}

      {term && hasEnded(term) && (
        <div className="rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Past terms are used for members' certificates. Edit only to fix mistakes.
        </div>
      )}

      {term && (
        <Card>
          <CardHeader>
            <CardTitle>{term.label}</CardTitle>
            <CardDescription>
              {formatDate(term.starts_on)} – {formatDate(term.ends_on)} · {items.length} member(s)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error ? (
              <div className="text-center py-8">
                <p className="text-red-600 mb-3">{error}</p>
                <Button onClick={() => refetch()}>Retry</Button>
              </div>
            ) : items.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No members in this term yet</div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-16">Order</TableHead>
                      <TableHead className="w-16">Photo</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Post</TableHead>
                      <TableHead>Served</TableHead>
                      <TableHead />
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>{row.sort_order}</TableCell>
                        <TableCell>
                          {row.photo ? (
                            <img src={row.photo} alt="" className="h-10 w-10 rounded-full object-cover" />
                          ) : (
                            <span className="text-muted-foreground/70">—</span>
                          )}
                        </TableCell>
                        <TableCell className="font-medium">
                          {row.name ?? '—'}
                          {row.member_id && (
                            <span className="block text-xs text-muted-foreground">{row.member_id}</span>
                          )}
                        </TableCell>
                        <TableCell>{row.post?.name ?? '—'}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          {formatDate(row.served_from)} – {formatDate(row.served_to)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={row.user_id ? 'default' : 'outline'}>
                            {row.user_id ? 'Linked' : 'Typed'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="outline" onClick={() => openEdit(row)}>
                              Edit
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => setDeleting(row)}>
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
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Member' : 'Add Member'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="account-search">Member account</Label>
              {form.account ? (
                <div className="flex items-center justify-between rounded-md border px-3 py-2">
                  <span>
                    {form.account.name}
                    {form.account.member_id && (
                      <span className="text-muted-foreground"> · {form.account.member_id}</span>
                    )}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setForm((f) => ({ ...f, account: null }))}
                  >
                    Clear
                  </Button>
                </div>
              ) : (
                <div className="relative">
                  <Input
                    id="account-search"
                    placeholder="Search by name or member ID (leave empty for someone without an account)"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    autoComplete="off"
                  />
                  {searchResults.length > 0 && (
                    <ul className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-md border bg-popover shadow">
                      {searchResults.map((m) => (
                        <li key={m.id}>
                          <button
                            type="button"
                            className="w-full px-3 py-2 text-left text-sm hover:bg-muted"
                            onClick={() => {
                              setForm((f) => ({
                                ...f,
                                account: { id: m.id, name: m.name, member_id: m.member_id },
                              }));
                              setSearch('');
                              setSearchResults([]);
                            }}
                          >
                            {m.name}
                            {m.member_id && <span className="text-muted-foreground"> · {m.member_id}</span>}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              {fieldError('user_id')}
            </div>

            <div>
              <Label htmlFor="name">
                {form.account ? 'Printed name (optional, overrides the account name)' : 'Name *'}
              </Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required={!form.account}
              />
              {fieldError('name')}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="profession">Profession</Label>
                <Input
                  id="profession"
                  placeholder={form.account ? 'From the account' : ''}
                  value={form.profession}
                  onChange={(e) => setForm((f) => ({ ...f, profession: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="institute">Institute / workplace</Label>
                <Input
                  id="institute"
                  placeholder={form.account ? 'From the account' : ''}
                  value={form.institute}
                  onChange={(e) => setForm((f) => ({ ...f, institute: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <Label>Post *</Label>
              <Select
                value={form.member_type_id == null ? undefined : String(form.member_type_id)}
                onValueChange={(v) => setForm((f) => ({ ...f, member_type_id: Number(v) }))}
              >
                <SelectTrigger aria-label="Post">
                  <SelectValue placeholder="Choose a post" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {memberTypes.map((t) => (
                    <SelectItem key={t.id} value={String(t.id)}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldError('member_type_id')}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="served_from">Served from</Label>
                <Input
                  id="served_from"
                  type="date"
                  min={term?.starts_on}
                  max={term?.ends_on}
                  value={form.served_from}
                  onChange={(e) => setForm((f) => ({ ...f, served_from: e.target.value }))}
                />
                {fieldError('served_from')}
              </div>
              <div>
                <Label htmlFor="served_to">Served to</Label>
                <Input
                  id="served_to"
                  type="date"
                  min={term?.starts_on}
                  max={term?.ends_on}
                  value={form.served_to}
                  onChange={(e) => setForm((f) => ({ ...f, served_to: e.target.value }))}
                />
                {fieldError('served_to')}
              </div>
            </div>

            {replacedMidTerm && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.show_in_archive}
                  onChange={(e) => setForm((f) => ({ ...f, show_in_archive: e.target.checked }))}
                />
                Show in archive (this person left before the term ended)
              </label>
            )}

            <div>
              <Label htmlFor="sort_order">Order</Label>
              <Input
                id="sort_order"
                type="number"
                min={0}
                placeholder="After the last member"
                value={form.sort_order}
                onChange={(e) => setForm((f) => ({ ...f, sort_order: e.target.value }))}
              />
            </div>

            <div>
              <Label htmlFor="photo">Photo</Label>
              <Input
                id="photo"
                type="file"
                accept="image/jpeg,image/png,image/jpg"
                onChange={(e) => {
                  setPhotoFile(e.target.files?.[0] ?? null);
                  setRemovePhoto(false);
                }}
              />
              {(photoFile || (editing?.typed_photo && !removePhoto)) && (
                <div className="mt-2 flex items-center gap-3">
                  <img
                    src={photoFile ? URL.createObjectURL(photoFile) : editing?.typed_photo ?? ''}
                    alt="Preview"
                    className="h-20 w-20 rounded object-cover"
                  />
                  {!photoFile && (
                    <Button type="button" size="sm" variant="outline" onClick={() => setRemovePhoto(true)}>
                      Remove
                    </Button>
                  )}
                </div>
              )}
              {form.account && !photoFile && !editing?.typed_photo && (
                <p className="text-xs text-muted-foreground mt-1">Leave empty to use the account photo.</p>
              )}
              {fieldError('photo')}
            </div>

            {isSignatoryPost && (
              <div>
                <Label htmlFor="signature">Signature (printed on certificates and admit cards)</Label>
                <Input
                  id="signature"
                  type="file"
                  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                  onChange={(e) => {
                    setSignatureFile(e.target.files?.[0] ?? null);
                    setRemoveSignature(false);
                  }}
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  JPG or PNG, up to 2 MB. A transparent or white background prints best.
                </p>
                {(signatureFile || (editing?.signature && !removeSignature)) && (
                  <div className="mt-2 flex items-center gap-3">
                    <img
                      src={signatureFile ? URL.createObjectURL(signatureFile) : editing?.signature ?? ''}
                      alt="Signature preview"
                      className="h-14 max-w-[200px] object-contain"
                    />
                    {!signatureFile && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setRemoveSignature(true)}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                )}
                {fieldError('signature')}
              </div>
            )}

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

      <AlertDialog open={deleting != null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {deleting?.name ?? 'member'}</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the entry from the {term?.label} executive committee. Self-declarations are
              kept. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700"
              disabled={deleteLoading}
            >
              {deleteLoading ? 'Removing...' : 'Remove'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
