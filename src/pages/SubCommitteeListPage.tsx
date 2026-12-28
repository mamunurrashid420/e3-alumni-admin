import { useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import { useCommitteeTerms } from '@/hooks/useCommitteeTerms';
import { useSubCommittee } from '@/hooks/useSubCommittee';
import { TermSelect } from '@/components/TermSelect';
import { ExportExcelButton } from '@/components/ExportExcelButton';
import { findSubCommittee, type SubCommitteeInfo } from '@/lib/subCommittees';
import { handleApiError } from '@/lib/errorHandler';
import { todayIso } from '@/lib/committeeTerms';
import type { CommitteeTerm, SubCommitteeMember } from '@/types/api';
import { Button } from '@/components/ui/button';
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

const emptyForm = {
  name: '',
  designation: '',
  ssc_batch: '',
  village: '',
  mobile_number: '',
  occupation: '',
  duties: '',
  remarks: '',
};
type FormState = typeof emptyForm;
type TextField = keyof FormState;

/** Route entry: `/committees/:committee`. Unknown committees go to the Organising Committee. */
export function SubCommitteeRoute() {
  const { committee } = useParams();
  const info = findSubCommittee(committee);
  if (!info) {
    return <Navigate to="/committees/organising" replace />;
  }
  // Keyed so switching committees starts with a fresh term, search and dialog state.
  return <SubCommitteeListPage key={info.slug} committee={info} />;
}

/**
 * The term picked on any committee page. Admins usually walk through all ten committees for one term (e.g. setting
 * up an upcoming term), so the choice survives moving between committee pages; it resets on a full page reload.
 */
let rememberedTermId: number | null = null;

function termStatus(term: CommitteeTerm): string {
  if (term.is_current) return 'current';
  return term.starts_on > todayIso() ? 'upcoming' : 'past';
}

function SubCommitteeListPage({ committee }: { committee: SubCommitteeInfo }) {
  const { terms, currentTerm, loading: termsLoading } = useCommitteeTerms();
  const [pickedTermId, setPickedTermIdState] = useState<number | null>(rememberedTermId);
  const setPickedTermId = (id: number | null) => {
    rememberedTermId = id;
    setPickedTermIdState(id);
  };
  const pickedTermExists = pickedTermId != null && terms.some((term) => term.id === pickedTermId);
  const termId = (pickedTermExists ? pickedTermId : null) ?? currentTerm?.id ?? null;
  const selectedTerm = terms.find((term) => term.id === termId) ?? null;
  const [searchInput, setSearchInput] = useRememberedState('searchInput', '');
  const [search, setSearch] = useRememberedState('search', '');
  const { items, setItems, loading, error, refetch } = useSubCommittee(committee.slug, termId, search);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SubCommitteeMember | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, setSearch]);

  const searching = search !== '';

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setPhotoFile(null);
    setDialogOpen(true);
  };

  const openEdit = (row: SubCommitteeMember) => {
    setEditing(row);
    setForm({
      name: row.name,
      designation: row.designation ?? '',
      ssc_batch: row.ssc_batch != null ? String(row.ssc_batch) : '',
      village: row.village ?? '',
      mobile_number: row.mobile_number ?? '',
      occupation: row.occupation ?? '',
      duties: row.duties ?? '',
      remarks: row.remarks ?? '',
    });
    setPhotoFile(null);
    setDialogOpen(true);
  };

  const setField = (field: TextField) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = new FormData();
    (Object.keys(form) as TextField[]).forEach((field) => body.append(field, form[field].trim()));
    if (photoFile) {
      body.append('photo', photoFile);
    }
    setSubmitting(true);
    try {
      if (editing) {
        await apiClient.updateSubCommitteeMember(editing.id, body);
        toast.success('Member updated');
      } else {
        if (termId == null) {
          toast.error('Create a committee term first');
          return;
        }
        body.append('committee_term_id', String(termId));
        body.append('committee', committee.slug);
        await apiClient.createSubCommitteeMember(body);
        toast.success('Member added');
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
    if (termId == null || target < 0 || target >= items.length) return;
    const reordered = [...items];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setBusyId(items[index].id);
    try {
      const response = await apiClient.reorderSubCommitteeMembers(
        termId,
        committee.slug,
        reordered.map((item) => item.id)
      );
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
      await apiClient.deleteSubCommitteeMember(deleteId);
      toast.success('Member removed');
      setDeleteId(null);
      refetch();
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  if ((termsLoading || loading) && items.length === 0 && !searching) {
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
    <div className="space-y-4 lg:space-y-6">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="text-2xl xl:text-3xl font-bold">{committee.label}</h1>
          <p className="text-sm lg:text-base text-muted-foreground mt-1">
            {selectedTerm
              ? `Members for the ${selectedTerm.label} term (${termStatus(selectedTerm)})`
              : 'Members of this committee for the selected term'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <TermSelect terms={terms} value={termId} onChange={setPickedTermId} />
          <Input
            type="search"
            placeholder="Search name, mobile, village…"
            aria-label="Search members"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-56"
          />
          <ExportExcelButton
            endpoint={endpoints.exports.subCommittees}
            filePrefix="sub-committees"
            params={{ committee: committee.slug, term: termId ?? undefined, search: search || undefined }}
          />
          <Button onClick={openAdd} disabled={termId == null}>
            Add Member
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Members</CardTitle>
          <CardDescription>
            {items.length} member(s)
            {searching && ' matching the search — clear the search to change the order'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {termId == null ? 'Create a committee term first' : searching ? 'No matching members' : 'No members yet'}
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24">Order</TableHead>
                    <TableHead className="w-16">Photo</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Designation</TableHead>
                    <TableHead>SSC Batch</TableHead>
                    <TableHead>Village</TableHead>
                    <TableHead>Mobile</TableHead>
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
                            disabled={searching || index === 0 || busyId !== null}
                            onClick={() => move(index, -1)}
                          >
                            <ArrowUp className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="outline"
                            className="h-8 w-8"
                            aria-label={`Move ${row.name} down`}
                            disabled={searching || index === items.length - 1 || busyId !== null}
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
                      <TableCell className="font-medium">{row.name}</TableCell>
                      <TableCell>{row.designation ?? '—'}</TableCell>
                      <TableCell>{row.ssc_batch ?? '—'}</TableCell>
                      <TableCell>{row.village ?? '—'}</TableCell>
                      <TableCell>{row.mobile_number ?? '—'}</TableCell>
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
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Member' : 'Add Member'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">Name *</Label>
              <Input id="name" value={form.name} onChange={setField('name')} required maxLength={255} />
            </div>
            <div>
              <Label htmlFor="designation">Designation</Label>
              <Input
                id="designation"
                value={form.designation}
                onChange={setField('designation')}
                placeholder="e.g. Convener, Member Secretary, Member"
                maxLength={255}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="ssc_batch">SSC Batch</Label>
                <Input
                  id="ssc_batch"
                  type="number"
                  min={1900}
                  max={2100}
                  value={form.ssc_batch}
                  onChange={setField('ssc_batch')}
                />
              </div>
              <div>
                <Label htmlFor="mobile_number">Mobile number</Label>
                <Input id="mobile_number" value={form.mobile_number} onChange={setField('mobile_number')} maxLength={20} />
              </div>
            </div>
            <div>
              <Label htmlFor="village">Village</Label>
              <Input id="village" value={form.village} onChange={setField('village')} maxLength={255} />
            </div>
            <div>
              <Label htmlFor="occupation">Occupation with institute / workplace</Label>
              <Input id="occupation" value={form.occupation} onChange={setField('occupation')} maxLength={255} />
            </div>
            <div>
              <Label htmlFor="duties">Duties &amp; responsibilities</Label>
              <textarea
                id="duties"
                rows={3}
                className={textareaClass}
                value={form.duties}
                onChange={setField('duties')}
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
              <p className="text-xs text-muted-foreground mt-1">Admin only — not shown on the website.</p>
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
                <div className="mt-2">
                  <img
                    src={photoFile ? URL.createObjectURL(photoFile) : editing?.photo ?? ''}
                    alt="Preview"
                    className="h-20 w-20 rounded object-cover"
                  />
                </div>
              )}
            </div>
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
            <AlertDialogTitle>Delete member</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove this member? This cannot be undone.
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
