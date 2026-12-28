import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelfDeclarations } from '@/hooks/useSelfDeclarations';
import { apiClient } from '@/api/client';
import type { SelfDeclaration, SelfDeclarationStatus } from '@/types/api';
import { useCommitteeTerms } from '@/hooks/useCommitteeTerms';
import { TermSelect } from '@/components/TermSelect';
import { approveConfirmText } from '@/lib/selfDeclarations';
import { Button } from '@/components/ui/button';
import { ExportExcelButton } from '@/components/ExportExcelButton';
import { DownloadDeclarationButton } from '@/components/selfDeclaration/DownloadDeclarationButton';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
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
  SELF_DECLARATION_STATUS_LABELS,
  SELF_DECLARATION_STATUSES,
} from '@/lib/constants';
import { formatDate } from '@/lib/format';
import { handleApiError } from '@/lib/errorHandler';
import { toast } from 'sonner';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Pagination } from '@/components/ui/pagination';
import { usePageInRange, useRememberedState } from '@/lib/backNavigation';

export function SelfDeclarationsListPage() {
  const [statusFilter, setStatusFilter] = useRememberedState<SelfDeclarationStatus | undefined>('statusFilter', undefined);
  const [currentPage, setCurrentPage] = useRememberedState('currentPage', 1);
  const { terms, currentTerm, loading: termsLoading } = useCommitteeTerms();
  // undefined = not picked yet (defaults to the current term); null = all terms
  const [pickedTermId, setPickedTermId] = useRememberedState<number | null | undefined>('pickedTermId', undefined);
  const termId = pickedTermId === undefined ? currentTerm?.id ?? null : pickedTermId;
  const { selfDeclarations, loading, error, pagination, refetch } =
    useSelfDeclarations(statusFilter, currentPage, termId, !termsLoading);
  usePageInRange(currentPage, pagination?.last_page, setCurrentPage);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    action: 'approve' | 'reject' | null;
    selfDeclarationId: number | null;
    selfDeclarationName: string;
    approveText: string;
  }>({
    open: false,
    action: null,
    selfDeclarationId: null,
    selfDeclarationName: '',
    approveText: '',
  });

  const handleApprove = async (id: number) => {
    setActionLoading(id);
    try {
      const response = await apiClient.approveSelfDeclaration(id);
      toast.success(response.message);
      refetch();
    } catch (err) {
      const errorMessage = handleApiError(err);
      toast.error(errorMessage);
    } finally {
      setActionLoading(null);
      setConfirmDialog({
        open: false,
        action: null,
        selfDeclarationId: null,
        selfDeclarationName: '',
        approveText: '',
      });
    }
  };

  const handleReject = async (id: number) => {
    setActionLoading(id);
    try {
      await apiClient.rejectSelfDeclaration(id);
      toast.success('Self-declaration rejected successfully');
      refetch();
    } catch (err) {
      const errorMessage = handleApiError(err);
      toast.error(errorMessage);
    } finally {
      setActionLoading(null);
      setConfirmDialog({
        open: false,
        action: null,
        selfDeclarationId: null,
        selfDeclarationName: '',
        approveText: '',
      });
    }
  };

  const openConfirmDialog = (action: 'approve' | 'reject', declaration: SelfDeclaration) => {
    setConfirmDialog({
      open: true,
      action,
      selfDeclarationId: declaration.id,
      selfDeclarationName: declaration.name,
      approveText: approveConfirmText(declaration),
    });
  };

  const handleConfirm = () => {
    if (confirmDialog.action === 'approve' && confirmDialog.selfDeclarationId) {
      handleApprove(confirmDialog.selfDeclarationId);
    } else if (confirmDialog.action === 'reject' && confirmDialog.selfDeclarationId) {
      handleReject(confirmDialog.selfDeclarationId);
    }
  };

  const getStatusBadgeVariant = (status: SelfDeclarationStatus) => {
    switch (status) {
      case 'APPROVED':
        return 'default';
      case 'REJECTED':
        return 'destructive';
      case 'PENDING':
        return 'secondary';
      default:
        return 'secondary';
    }
  };

  if (loading && selfDeclarations.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-4 border-border border-t-blue-600 rounded-full animate-spin" />
          <div className="text-lg">Loading self-declarations...</div>
        </div>
      </div>
    );
  }

  if (error && selfDeclarations.length === 0) {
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl xl:text-3xl font-bold">Self Declarations</h1>
          <p className="text-sm lg:text-base text-muted-foreground mt-1">
            Manage and review self-declaration submissions
          </p>
        </div>
        <ExportExcelButton
          endpoint={endpoints.exports.selfDeclarations}
          filePrefix="self-declarations"
          params={{ status: statusFilter, term: termId ?? undefined }}
        />
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle>Self Declarations</CardTitle>
              <CardDescription>
                {pagination && (
                  <>
                    Showing {pagination.from} to {pagination.to} of{' '}
                    {pagination.total} self-declarations
                  </>
                )}
              </CardDescription>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
            <TermSelect
              terms={terms}
              value={termId}
              onChange={(value) => {
                setPickedTermId(value);
                setCurrentPage(1);
              }}
              allowAll
              className="w-full sm:w-56"
            />
            <div className="w-full sm:w-48">
              <Select
                value={statusFilter || 'all'}
                onValueChange={(value) => {
                  setStatusFilter(
                    value === 'all' ? undefined : (value as SelfDeclarationStatus)
                  );
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {SELF_DECLARATION_STATUSES.map((status) => (
                    <SelectItem key={status} value={status}>
                      {SELF_DECLARATION_STATUS_LABELS[status]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {selfDeclarations.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No self-declarations found
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>User Name</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Designation</TableHead>
                    <TableHead>Term</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {selfDeclarations.map((declaration) => (
                    <TableRow key={declaration.id}>
                      <TableCell className="font-medium">{declaration.id}</TableCell>
                      <TableCell>
                        {declaration.user?.name || 'N/A'}
                      </TableCell>
                      <TableCell>{declaration.name}</TableCell>
                      <TableCell>
                        {declaration.secondary_member_type?.name || 'N/A'}
                      </TableCell>
                      <TableCell>{declaration.committee_term?.label ?? '—'}</TableCell>
                      <TableCell>{formatDate(declaration.date)}</TableCell>
                      <TableCell>
                        <Badge variant={getStatusBadgeVariant(declaration.status)}>
                          {SELF_DECLARATION_STATUS_LABELS[declaration.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          {declaration.status === 'PENDING' && (
                            <>
                              <Button
                                size="sm"
                                onClick={() =>
                                  openConfirmDialog('approve', declaration)
                                }
                                disabled={actionLoading === declaration.id}
                              >
                                {actionLoading === declaration.id
                                  ? 'Processing...'
                                  : 'Approve'}
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() =>
                                  openConfirmDialog('reject', declaration)
                                }
                                disabled={actionLoading === declaration.id}
                              >
                                {actionLoading === declaration.id
                                  ? 'Processing...'
                                  : 'Reject'}
                              </Button>
                            </>
                          )}
                          <Button size="sm" variant="outline" asChild>
                            <Link to={`/self-declarations/${declaration.id}`}>
                              View
                            </Link>
                          </Button>
                          <DownloadDeclarationButton id={declaration.id} compact />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {pagination && pagination.last_page > 1 && (
            <div className="mt-4">
              <Pagination
                pagination={pagination}
                onPageChange={setCurrentPage}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        open={confirmDialog.open}
        onOpenChange={(open) =>
          setConfirmDialog((prev) => ({ ...prev, open }))
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmDialog.action === 'approve'
                ? 'Approve Self-Declaration'
                : 'Reject Self-Declaration'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDialog.action === 'approve' ? (
                confirmDialog.approveText
              ) : (
                <>
                  Are you sure you want to reject the self-declaration for{' '}
                  <strong>{confirmDialog.selfDeclarationName}</strong>? This action cannot be undone.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirm}
              className={
                confirmDialog.action === 'reject'
                  ? 'bg-red-600 hover:bg-red-700'
                  : ''
              }
            >
              {confirmDialog.action === 'approve' ? 'Approve' : 'Reject'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
