import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import { ExportExcelButton } from '@/components/ExportExcelButton';
import { Pagination } from '@/components/ui/pagination';
import { handleApiError } from '@/lib/errorHandler';
import type { DataList, DataListColumn, DataListRow, DataListRowPage } from '@/types/api';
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

const PER_PAGE = 50;
/** How many columns the table shows; the full row opens in the form and every column is in the export. */
const TABLE_COLUMNS = 5;
const textareaClass =
  'flex w-full rounded-md border border-input bg-card px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';
const selectClass =
  'flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

/** Route entry: `/data-lists/:slug`. Keyed so switching lists starts with fresh search, page and dialogs. */
export function DataListRoute() {
  const { slug = '' } = useParams();
  return <DataListPage key={slug} slug={slug} />;
}

/** Columns grouped into consecutive runs by section, for the row form. */
function sectionRuns(columns: DataListColumn[]): { section: string | null; columns: DataListColumn[] }[] {
  const runs: { section: string | null; columns: DataListColumn[] }[] = [];
  for (const column of columns) {
    const last = runs[runs.length - 1];
    if (last && last.section === column.section) last.columns.push(column);
    else runs.push({ section: column.section, columns: [column] });
  }
  return runs;
}

function CellValue({ column, value }: { column: DataListColumn; value: string | number | null | undefined }) {
  if (value == null || value === '') return <span className="text-muted-foreground/70">—</span>;
  if (column.type === 'photo') return <img src={String(value)} alt="" className="h-10 w-10 rounded object-cover" />;
  const text = String(value);
  return <span title={text}>{text.length > 60 ? `${text.slice(0, 60)}…` : text}</span>;
}

function DataListPage({ slug }: { slug: string }) {
  const [list, setList] = useState<DataList | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [rowsPage, setRowsPage] = useState<DataListRowPage | null>(null);
  const [rowsLoading, setRowsLoading] = useState(true);
  const [rowsError, setRowsError] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const [editing, setEditing] = useState<DataListRow | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [removePhotos, setRemovePhotos] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [deleteRow, setDeleteRow] = useState<DataListRow | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const loadList = useCallback(() => {
    setListError(null);
    apiClient
      .getDataList(slug)
      .then((res) => setList(res.data))
      .catch((err) => setListError(handleApiError(err)));
  }, [slug]);

  const loadRows = useCallback(async () => {
    const request = ++latestRequest.current;
    setRowsLoading(true);
    setRowsError(null);
    try {
      const response = await apiClient.getDataListRows(slug, { search: search || undefined, page, per_page: PER_PAGE });
      if (request === latestRequest.current) setRowsPage(response);
    } catch (err) {
      if (request === latestRequest.current) setRowsError(handleApiError(err));
    } finally {
      if (request === latestRequest.current) setRowsLoading(false);
    }
  }, [slug, search, page]);

  useEffect(loadList, [loadList]);
  useEffect(() => {
    loadRows();
  }, [loadRows]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  if (listError) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>List not available</CardTitle>
          <CardDescription>{listError}</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-2">
          <Button onClick={loadList}>Retry</Button>
          <Button variant="outline" asChild>
            <Link to="/lists/manage">Manage lists</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }
  if (!list) {
    return <div className="py-16 text-center text-muted-foreground">Loading…</div>;
  }

  const shownColumns = list.columns.slice(0, TABLE_COLUMNS);
  const rows = rowsPage?.data ?? [];
  const meta = rowsPage?.meta ?? null;
  const searching = search !== '';

  const openAdd = () => {
    setEditing(null);
    setValues({});
    setFiles({});
    setRemovePhotos([]);
    setDialogOpen(true);
  };

  const openEdit = (row: DataListRow) => {
    setEditing(row);
    const next: Record<string, string> = {};
    for (const column of list.columns) {
      const value = row.values[column.key];
      if (column.type !== 'photo' && value != null) next[column.key] = String(value);
    }
    setValues(next);
    setFiles({});
    setRemovePhotos([]);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = new FormData();
    for (const column of list.columns) {
      if (column.type === 'photo') {
        const file = files[column.key];
        if (file) body.append(`values[${column.key}]`, file);
        else if (removePhotos.includes(column.key)) body.append('remove_photos[]', column.key);
      } else {
        body.append(`values[${column.key}]`, (values[column.key] ?? '').trim());
      }
    }
    setSubmitting(true);
    try {
      if (editing) {
        await apiClient.updateDataListRow(slug, editing.id, body);
        toast.success('Row updated');
      } else {
        await apiClient.createDataListRow(slug, body);
        toast.success('Row added');
      }
      setDialogOpen(false);
      loadRows();
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const move = async (row: DataListRow, direction: 'up' | 'down') => {
    setBusyId(row.id);
    try {
      await apiClient.moveDataListRow(slug, row.id, direction);
      await loadRows();
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteRow) return;
    try {
      await apiClient.deleteDataListRow(slug, deleteRow.id);
      toast.success('Row deleted');
      setDeleteRow(null);
      loadRows();
    } catch (err) {
      toast.error(handleApiError(err));
    }
  };

  const fieldFor = (column: DataListColumn) => {
    const id = `field-${column.key}`;
    const label = (
      <Label htmlFor={id}>
        {column.label}
        {column.required && ' *'}
      </Label>
    );
    const value = values[column.key] ?? '';
    const set = (next: string) => setValues((v) => ({ ...v, [column.key]: next }));

    if (column.type === 'photo') {
      const current = editing?.values[column.key];
      const file = files[column.key];
      const removing = removePhotos.includes(column.key);
      return (
        <div key={column.key} className="sm:col-span-2">
          {label}
          <Input
            id={id}
            type="file"
            accept="image/jpeg,image/png,image/jpg"
            required={column.required && !current && !file}
            onChange={(e) => setFiles((f) => ({ ...f, [column.key]: e.target.files?.[0] ?? null }))}
          />
          {(file || (current && !removing)) && (
            <img
              src={file ? URL.createObjectURL(file) : String(current)}
              alt="Preview"
              className="mt-2 h-20 w-20 rounded object-cover"
            />
          )}
          {current && !file && !column.required && (
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={removing}
                onChange={(e) =>
                  setRemovePhotos((keys) =>
                    e.target.checked ? [...keys, column.key] : keys.filter((key) => key !== column.key)
                  )
                }
              />
              Remove this photo
            </label>
          )}
        </div>
      );
    }
    if (column.type === 'long_text') {
      return (
        <div key={column.key} className="sm:col-span-2">
          {label}
          <textarea
            id={id}
            rows={3}
            className={textareaClass}
            value={value}
            required={column.required}
            maxLength={10000}
            onChange={(e) => set(e.target.value)}
          />
        </div>
      );
    }
    if (column.type === 'dropdown') {
      const options = value && !column.options.includes(value) ? [...column.options, value] : column.options;
      return (
        <div key={column.key}>
          {label}
          <select id={id} className={selectClass} value={value} required={column.required} onChange={(e) => set(e.target.value)}>
            <option value="">—</option>
            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      );
    }
    const inputType = { text: 'text', number: 'number', phone: 'tel', email: 'email', date: 'date' }[column.type];
    return (
      <div key={column.key}>
        {label}
        <Input
          id={id}
          type={inputType}
          step={column.type === 'number' ? 'any' : undefined}
          value={value}
          required={column.required}
          maxLength={column.type === 'phone' ? 30 : column.type === 'text' ? 1000 : undefined}
          onChange={(e) => set(e.target.value)}
        />
      </div>
    );
  };

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="text-2xl xl:text-3xl font-bold">{list.name}</h1>
          <p className="text-sm lg:text-base text-muted-foreground mt-1">
            {list.group} · {list.columns.length} column(s) ·{' '}
            <Link to={`/lists/manage/${list.slug}/columns`} className="text-primary hover:underline">
              Edit columns
            </Link>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Input
            type="search"
            placeholder="Search…"
            aria-label={`Search ${list.name}`}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-56"
          />
          <ExportExcelButton
            endpoint={endpoints.exports.dataListRows(list.slug)}
            filePrefix={list.slug}
            params={{ search: search || undefined }}
          />
          <Button onClick={openAdd} disabled={list.columns.length === 0}>
            Add Row
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Rows</CardTitle>
          <CardDescription>
            {meta ? `${meta.total} row(s)` : ' '}
            {searching && ' matching the search — clear the search to change the order'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {list.columns.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              This list has no columns yet.{' '}
              <Link to={`/lists/manage/${list.slug}/columns`} className="text-primary hover:underline">
                Add columns
              </Link>
            </div>
          ) : rowsError ? (
            <div className="text-center py-8 space-y-3">
              <p className="text-red-600">{rowsError}</p>
              <Button onClick={() => loadRows()}>Retry</Button>
            </div>
          ) : rowsLoading && rows.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">Loading…</div>
          ) : rows.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">{searching ? 'No matching rows' : 'No rows yet'}</div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24">Order</TableHead>
                    <TableHead className="w-12">#</TableHead>
                    {shownColumns.map((column) => (
                      <TableHead key={column.key}>{column.label}</TableHead>
                    ))}
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row, index) => {
                    const serial = (meta?.from ?? 1) + index;
                    const isFirst = serial === 1;
                    const isLast = meta != null && serial === meta.total;
                    return (
                      <TableRow key={row.id}>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              size="icon"
                              variant="outline"
                              className="h-8 w-8"
                              aria-label={`Move row ${serial} up`}
                              disabled={searching || isFirst || busyId !== null}
                              onClick={() => move(row, 'up')}
                            >
                              <ArrowUp className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="outline"
                              className="h-8 w-8"
                              aria-label={`Move row ${serial} down`}
                              disabled={searching || isLast || busyId !== null}
                              onClick={() => move(row, 'down')}
                            >
                              <ArrowDown className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{searching ? '—' : serial}</TableCell>
                        {shownColumns.map((column) => (
                          <TableCell key={column.key}>
                            <CellValue column={column} value={row.values[column.key]} />
                          </TableCell>
                        ))}
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="outline" onClick={() => openEdit(row)}>
                              Edit
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => setDeleteRow(row)}>
                              Delete
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${list.name} row` : `Add to ${list.name}`}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-5">
            {sectionRuns(list.columns).map((run, index) => (
              <fieldset key={`${run.section ?? ''}-${index}`} className="space-y-3">
                {run.section && <legend className="text-sm font-semibold text-foreground/80">{run.section}</legend>}
                <div className="grid gap-3 sm:grid-cols-2">{run.columns.map(fieldFor)}</div>
              </fieldset>
            ))}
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

      <AlertDialog open={deleteRow != null} onOpenChange={(open) => !open && setDeleteRow(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete row</AlertDialogTitle>
            <AlertDialogDescription>This deletes the row and its photos. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
