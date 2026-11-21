import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { useConstitutionPages } from '@/hooks/useConstitutionPages';
import { apiClient } from '@/api/client';
import type { ConstitutionPage } from '@/types/api';
import { Button } from '@/components/ui/button';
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { handleApiError } from '@/lib/errorHandler';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export function ConstitutionPagesListPage() {
  const navigate = useNavigate();
  const { items, setItems, loading, error, refetch } = useConstitutionPages();
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ConstitutionPage | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const move = async (siblings: ConstitutionPage[], index: number, direction: -1 | 1, parentId: number | null) => {
    const target = index + direction;
    if (target < 0 || target >= siblings.length) return;
    const reordered = [...siblings];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setBusy(true);
    try {
      const response = await apiClient.reorderConstitutionPages(
        parentId,
        reordered.map((item) => item.id)
      );
      setItems(response.data);
    } catch (err) {
      toast.error(handleApiError(err));
      refetch();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await apiClient.deleteConstitutionPage(deleteTarget.id);
      toast.success('Page deleted');
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  const renderRow = (row: ConstitutionPage, index: number, siblings: ConstitutionPage[], parentId: number | null) => (
    <div
      key={row.id}
      className={cn(
        'flex flex-wrap items-center gap-3 px-3 py-2 border-b last:border-b-0',
        parentId !== null && 'pl-10 bg-muted/30'
      )}
    >
      <div className="flex gap-1">
        <Button
          size="icon"
          variant="outline"
          className="h-8 w-8"
          aria-label={`Move ${row.title} up`}
          disabled={index === 0 || busy}
          onClick={() => move(siblings, index, -1, parentId)}
        >
          <ArrowUp className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant="outline"
          className="h-8 w-8"
          aria-label={`Move ${row.title} down`}
          disabled={index === siblings.length - 1 || busy}
          onClick={() => move(siblings, index, 1, parentId)}
        >
          <ArrowDown className="h-4 w-4" />
        </Button>
      </div>
      <div className="min-w-0 flex-1">
        <span className={cn('font-medium', parentId === null ? '' : 'text-sm')}>{row.title}</span>
        <span className="ml-2 text-sm text-muted-foreground">/{row.slug}</span>
        {row.is_hidden && (
          <span className="ml-2 rounded bg-muted px-2 py-0.5 text-xs text-foreground/80">Hidden</span>
        )}
      </div>
      <div className="flex gap-2">
        {parentId === null && (
          <Button size="sm" variant="outline" onClick={() => navigate(`/constitution-pages/new?parent=${row.id}`)}>
            Add subpage
          </Button>
        )}
        <Button size="sm" variant="outline" onClick={() => navigate(`/constitution-pages/${row.id}/edit`)}>
          Edit
        </Button>
        <Button size="sm" variant="destructive" onClick={() => setDeleteTarget(row)}>
          Delete
        </Button>
      </div>
    </div>
  );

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

  const childCount = deleteTarget?.children?.length ?? 0;

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl xl:text-3xl font-bold">Constitution</h1>
          <p className="text-sm lg:text-base text-muted-foreground mt-1">Pages and subpages of the public constitution, in display order</p>
        </div>
        <Button onClick={() => navigate('/constitution-pages/new')}>New page</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pages</CardTitle>
          <CardDescription>{items.length} page(s)</CardDescription>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No pages yet</div>
          ) : (
            <div className="rounded-md border">
              {items.map((page, index) => {
                const children = page.children ?? [];
                return (
                  <div key={page.id} className="border-b last:border-b-0">
                    {renderRow(page, index, items, null)}
                    {children.map((child, childIndex) => renderRow(child, childIndex, children, page.id))}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={deleteTarget != null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete page</AlertDialogTitle>
            <AlertDialogDescription>
              Delete “{deleteTarget?.title}”? This cannot be undone.
              {childCount > 0 && ` This also deletes its ${childCount} subpages.`}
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
