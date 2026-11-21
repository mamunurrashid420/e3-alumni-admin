import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/api/client';
import { handleApiError } from '@/lib/errorHandler';
import { useDataListsStore } from '@/stores/dataListsStore';
import type { DataList, DataListColumn, DataListColumnType } from '@/types/api';
import { Badge } from '@/components/ui/badge';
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

const TYPE_LABELS: Record<DataListColumnType, string> = {
  text: 'Text',
  long_text: 'Long text',
  number: 'Number',
  phone: 'Phone',
  email: 'Email',
  date: 'Date',
  photo: 'Photo',
  dropdown: 'Dropdown',
};
const textareaClass =
  'flex w-full rounded-md border border-input bg-card px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';
const selectClass =
  'flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-60';

/** Route entry: `/lists/manage/:slug/columns`. */
export function DataListColumnsRoute() {
  const { slug = '' } = useParams();
  return <DataListColumnsPage key={slug} slug={slug} />;
}

function DataListColumnsPage({ slug }: { slug: string }) {
  const reloadSidebar = useDataListsStore((state) => state.load);
  const [list, setList] = useState<DataList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<DataListColumn | null>(null);
  const [label, setLabel] = useState('');
  const [type, setType] = useState<DataListColumnType>('text');
  const [section, setSection] = useState('');
  const [required, setRequired] = useState(false);
  const [optionsText, setOptionsText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DataListColumn | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError(null);
    apiClient
      .getDataList(slug)
      .then((res) => setList(res.data))
      .catch((err) => setError(handleApiError(err)));
  }, [slug]);
  useEffect(load, [load]);

  /** Every column change answers with the whole list; keep the sidebar's copy in step too. */
  const applyList = (next: DataList) => {
    setList(next);
    reloadSidebar();
  };

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>List not available</CardTitle>
          <CardDescription>{error}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={load}>Retry</Button>
        </CardContent>
      </Card>
    );
  }
  if (!list) return <div className="py-16 text-center text-muted-foreground">Loading…</div>;

  const sections = [...new Set(list.columns.map((column) => column.section).filter(Boolean))] as string[];

  const openAdd = () => {
    setEditing(null);
    setLabel('');
    setType('text');
    setSection(list.columns[list.columns.length - 1]?.section ?? '');
    setRequired(false);
    setOptionsText('');
    setDialogOpen(true);
  };

  const openEdit = (column: DataListColumn) => {
    setEditing(column);
    setLabel(column.label);
    setType(column.type);
    setSection(column.section ?? '');
    setRequired(column.required);
    setOptionsText(column.options.join('\n'));
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const options = optionsText
      .split('\n')
      .map((option) => option.trim())
      .filter(Boolean);
    const input = {
      label: label.trim(),
      required,
      section: section.trim() || null,
      ...(type === 'dropdown' ? { options } : {}),
    };
    setSubmitting(true);
    try {
      const response = editing
        ? await apiClient.updateDataListColumn(slug, editing.id, input)
        : await apiClient.createDataListColumn(slug, { ...input, type });
      applyList(response.data);
      toast.success(editing ? 'Column updated' : 'Column added');
      setDialogOpen(false);
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= list.columns.length) return;
    const ids = list.columns.map((column) => column.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    setBusy(true);
    try {
      applyList((await apiClient.reorderDataListColumns(slug, ids)).data);
    } catch (err) {
      toast.error(handleApiError(err));
      load();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      applyList((await apiClient.deleteDataListColumn(slug, deleteTarget.id)).data);
      toast.success('Column deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl xl:text-3xl font-bold">{list.name}: Columns</h1>
          <p className="text-sm lg:text-base text-muted-foreground mt-1">
            <Link to="/lists/manage" className="text-primary hover:underline">
              Manage lists
            </Link>{' '}
            ·{' '}
            <Link to={`/data-lists/${list.slug}`} className="text-primary hover:underline">
              Open the list ({list.rows_count ?? 0} rows)
            </Link>
          </p>
        </div>
        <Button onClick={openAdd}>Add Column</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Columns</CardTitle>
          <CardDescription>
            The first five columns show in the list’s table; every column is in the form and the Excel export. A
            column’s type can’t change once created — delete it and add a new one instead.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {list.columns.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No columns yet</div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24">Order</TableHead>
                    <TableHead>Label</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Section</TableHead>
                    <TableHead>Choices</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {list.columns.map((column, index) => (
                    <TableRow key={column.id}>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            size="icon"
                            variant="outline"
                            className="h-8 w-8"
                            aria-label={`Move ${column.label} up`}
                            disabled={index === 0 || busy}
                            onClick={() => move(index, -1)}
                          >
                            <ArrowUp className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="outline"
                            className="h-8 w-8"
                            aria-label={`Move ${column.label} down`}
                            disabled={index === list.columns.length - 1 || busy}
                            onClick={() => move(index, 1)}
                          >
                            <ArrowDown className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">
                        {column.label}
                        {column.required && (
                          <Badge variant="outline" className="ml-2">
                            Required
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>{TYPE_LABELS[column.type]}</TableCell>
                      <TableCell>{column.section ?? '—'}</TableCell>
                      <TableCell className="max-w-[14rem] truncate">
                        {column.type === 'dropdown' ? column.options.join(', ') : '—'}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" onClick={() => openEdit(column)}>
                            Edit
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => setDeleteTarget(column)}>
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
            <DialogTitle>{editing ? 'Edit column' : 'Add column'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="column-label">Label *</Label>
              <Input id="column-label" value={label} onChange={(e) => setLabel(e.target.value)} required maxLength={255} />
            </div>
            <div>
              <Label htmlFor="column-type">Type</Label>
              <select
                id="column-type"
                className={selectClass}
                value={type}
                disabled={editing != null}
                onChange={(e) => setType(e.target.value as DataListColumnType)}
              >
                {(Object.keys(TYPE_LABELS) as DataListColumnType[]).map((t) => (
                  <option key={t} value={t}>
                    {TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
              {editing && <p className="text-xs text-muted-foreground mt-1">The type can’t be changed after the column is created.</p>}
            </div>
            {type === 'dropdown' && (
              <div>
                <Label htmlFor="column-options">Choices (one per line) *</Label>
                <textarea
                  id="column-options"
                  rows={4}
                  className={textareaClass}
                  value={optionsText}
                  onChange={(e) => setOptionsText(e.target.value)}
                  required
                />
              </div>
            )}
            <div>
              <Label htmlFor="column-section">Section</Label>
              <Input
                id="column-section"
                list="column-sections"
                value={section}
                onChange={(e) => setSection(e.target.value)}
                placeholder="Optional, groups fields in the form"
                maxLength={255}
              />
              <datalist id="column-sections">
                {sections.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={required} onChange={(e) => setRequired(e.target.checked)} />
              Required
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving...' : editing ? 'Save' : 'Add'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteTarget != null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete column “{deleteTarget?.label}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Its value is deleted from every row of this list ({list.rows_count ?? 0} row(s))
              {deleteTarget?.type === 'photo' ? ', including the photo files' : ''}. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700" disabled={busy}>
              Delete column and its data
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
