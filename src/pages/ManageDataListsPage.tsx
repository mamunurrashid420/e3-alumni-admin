import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { apiClient } from '@/api/client';
import { handleApiError } from '@/lib/errorHandler';
import { useDataListsStore } from '@/stores/dataListsStore';
import type { DataList } from '@/types/api';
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

/** Create, rename, regroup and delete the admin-built lists. Each list's columns are edited on their own page. */
export function ManageDataListsPage() {
  const { lists, loaded, load } = useDataListsStore();
  const navigate = useNavigate();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<DataList | null>(null);
  const [name, setName] = useState('');
  const [group, setGroup] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DataList | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Fresh row counts every time the page opens.
  useEffect(() => {
    load();
  }, [load]);

  const groups = [...new Set(['Services', 'School', ...lists.map((list) => list.group)])];

  const openCreate = () => {
    setEditing(null);
    setName('');
    setGroup('');
    setDialogOpen(true);
  };

  const openEdit = (list: DataList) => {
    setEditing(list);
    setName(list.name);
    setGroup(list.group);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editing) {
        await apiClient.updateDataList(editing.slug, { name: name.trim(), group: group.trim() });
        toast.success('List updated');
        setDialogOpen(false);
        await load();
      } else {
        const { data } = await apiClient.createDataList({ name: name.trim(), group: group.trim() });
        toast.success('List created — now add its columns');
        setDialogOpen(false);
        await load();
        navigate(`/lists/manage/${data.slug}/columns`);
      }
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.deleteDataList(deleteTarget.slug);
      toast.success('List deleted');
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl xl:text-3xl font-bold">Manage Lists</h1>
          <p className="text-sm lg:text-base text-muted-foreground mt-1">
            Lists for hospitals, ambulances, school records and anything else. Each appears in the sidebar under its
            group; a new group name makes a new sidebar section.
          </p>
        </div>
        <Button onClick={openCreate}>New List</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Lists</CardTitle>
          <CardDescription>{lists.length} list(s)</CardDescription>
        </CardHeader>
        <CardContent>
          {!loaded ? (
            <div className="text-center py-8 text-muted-foreground">Loading…</div>
          ) : lists.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No lists yet</div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Group</TableHead>
                    <TableHead>Columns</TableHead>
                    <TableHead>Rows</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lists.map((list) => (
                    <TableRow key={list.slug}>
                      <TableCell className="font-medium">
                        <Link to={`/data-lists/${list.slug}`} className="hover:underline">
                          {list.name}
                        </Link>
                      </TableCell>
                      <TableCell>{list.group}</TableCell>
                      <TableCell>{list.columns.length}</TableCell>
                      <TableCell>{list.rows_count ?? '—'}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2 flex-wrap">
                          <Button size="sm" variant="outline" asChild>
                            <Link to={`/lists/manage/${list.slug}/columns`}>Columns</Link>
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => openEdit(list)}>
                            Rename
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => setDeleteTarget(list)}>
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
            <DialogTitle>{editing ? 'Rename list' : 'New list'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="list-name">Name *</Label>
              <Input id="list-name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} />
            </div>
            <div>
              <Label htmlFor="list-group">Sidebar group *</Label>
              <Input
                id="list-group"
                list="list-groups"
                value={group}
                onChange={(e) => setGroup(e.target.value)}
                placeholder="e.g. Services or School"
                required
                maxLength={100}
              />
              <datalist id="list-groups">
                {groups.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </div>
            {editing && <p className="text-xs text-muted-foreground">The list’s web address stays the same after a rename.</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving...' : editing ? 'Save' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteTarget != null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleteTarget?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes the list with all {deleteTarget?.rows_count ?? 0} row(s) and their photos. Export it to
              Excel first if you may need the data. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700" disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete list'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
