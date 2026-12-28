import { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMembers } from '@/hooks/useMembers';
import { apiClient } from '@/api/client';
import type { MembershipType, Member } from '@/types/api';
import { Button } from '@/components/ui/button';
import { ExportExcelButton } from '@/components/ExportExcelButton';
import { DownloadFormButton } from '@/components/membershipForm/DownloadFormButton';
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
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Pagination } from '@/components/ui/pagination';
import { MEMBERSHIP_TYPE_LABELS } from '@/lib/constants';
import { formatDate } from '@/lib/format';
import { handleApiError } from '@/lib/errorHandler';
import { toast } from 'sonner';
import { Search, X, Pencil, UserMinus, UserCheck } from 'lucide-react';
import { usePageInRange, useRememberedState } from '@/lib/backNavigation';

export function MembersListPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useRememberedState('searchQuery', '');
  const [primaryMemberType, setPrimaryMemberType] = useRememberedState<
    MembershipType | undefined
  >('primaryMemberType', undefined);
  const [batchYear, setBatchYear] = useRememberedState<number | undefined>('batchYear', undefined);
  const [batchYears, setBatchYears] = useState<number[]>([]);
  const [currentPage, setCurrentPage] = useRememberedState('currentPage', 1);
  const [debouncedSearch, setDebouncedSearch] = useRememberedState('debouncedSearch', '');

  useEffect(() => {
    apiClient
      .getMemberBatchYears()
      .then(setBatchYears)
      .catch(() => setBatchYears([]));
  }, []);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Debounce search input
  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Nothing typed since the last search, e.g. on coming Back: keep the page number.
    if (searchQuery === debouncedSearch) return;

    timeoutRef.current = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1);
    }, 500);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [searchQuery, debouncedSearch, setDebouncedSearch, setCurrentPage]);

  const { members, loading, error, pagination, refetch } = useMembers({
    search: debouncedSearch || undefined,
    primaryMemberType,
    batchYear,
    page: currentPage,
  });
  usePageInRange(currentPage, pagination?.last_page, setCurrentPage);

  const handleClearSearch = useCallback(() => {
    setSearchQuery('');
    setPrimaryMemberType(undefined);
    setBatchYear(undefined);
    setCurrentPage(1);
  }, [setSearchQuery, setPrimaryMemberType, setBatchYear, setCurrentPage]);

  const handleBatchYearChange = useCallback((value: string) => {
    setBatchYear(value === 'all' ? undefined : Number(value));
    setCurrentPage(1);
  }, [setBatchYear, setCurrentPage]);

  const handleFilterChange = useCallback((value: string) => {
    setPrimaryMemberType(value === 'all' ? undefined : (value as MembershipType));
    setCurrentPage(1);
  }, [setPrimaryMemberType, setCurrentPage]);

  const [togglingDisabledId, setTogglingDisabledId] = useState<number | null>(null);

  const handleToggleDisabled = useCallback(
    async (e: React.MouseEvent, member: Member) => {
      e.stopPropagation();
      const isDisabling = !member.disabled_at;
      if (isDisabling && !confirm(`Disable ${member.name}? They will no longer be able to log in.`)) {
        return;
      }
      setTogglingDisabledId(member.id);
      try {
        if (isDisabling) {
          await apiClient.disableMember(member.id);
          toast.success(`${member.name} disabled`);
        } else {
          await apiClient.enableMember(member.id);
          toast.success(`${member.name} re-enabled`);
        }
        refetch();
      } catch (err) {
        toast.error(handleApiError(err));
      } finally {
        setTogglingDisabledId(null);
      }
    },
    [refetch]
  );

  const handleEdit = useCallback(
    (e: React.MouseEvent, id: number) => {
      e.stopPropagation();
      navigate(`/members/${id}`);
    },
    [navigate]
  );

  if (loading && members.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-4 border-border border-t-blue-600 rounded-full animate-spin" />
          <div className="text-lg">Loading members...</div>
        </div>
      </div>
    );
  }

  if (error && members.length === 0) {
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
          <h1 className="text-2xl xl:text-3xl font-bold">Members</h1>
          <p className="text-muted-foreground mt-1">
            View and manage all member users
          </p>
        </div>
        <ExportExcelButton
          endpoint={endpoints.exports.members}
          filePrefix="members"
          params={{
            search: debouncedSearch || undefined,
            primary_member_type: primaryMemberType,
            batch_year: batchYear,
          }}
        />
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground/70 w-5 h-5" />
                <Input
                  type="text"
                  placeholder="Search by name, email, or member ID"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="w-48">
                <Select
                  value={primaryMemberType || 'all'}
                  onValueChange={handleFilterChange}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="GENERAL">General</SelectItem>
                    <SelectItem value="LIFETIME">Lifetime</SelectItem>
                    <SelectItem value="ASSOCIATE">Associate</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="w-40">
                <Select
                  value={batchYear === undefined ? 'all' : String(batchYear)}
                  onValueChange={handleBatchYearChange}
                >
                  <SelectTrigger aria-label="Filter by batch">
                    <SelectValue placeholder="Filter by batch" />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    <SelectItem value="all">All Batches</SelectItem>
                    {batchYears.map((year) => (
                      <SelectItem key={year} value={String(year)}>
                        Batch {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {(searchQuery || primaryMemberType || batchYear !== undefined) && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClearSearch}
                  className="gap-2"
                >
                  <X className="w-4 h-4" />
                  Clear
                </Button>
              )}
            </div>
            {pagination && (
              <CardDescription>
                Showing {pagination.from} to {pagination.to} of{' '}
                {pagination.total} members
              </CardDescription>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {members.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No members found
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Member ID</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Primary Type</TableHead>
                    <TableHead>Expires</TableHead>
                    <TableHead>Current Post</TableHead>
                    <TableHead>Email Verified</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="w-[170px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {members.map((member) => (
                    <TableRow
                      key={member.id}
                      className="cursor-pointer hover:bg-muted/60"
                      onClick={() => navigate(`/members/${member.id}`)}
                    >
                      <TableCell className="font-medium">{member.id}</TableCell>
                      <TableCell>{member.name}</TableCell>
                      <TableCell>{member.email}</TableCell>
                      <TableCell>
                        {member.member_id ? (
                          <Badge variant="outline">{member.member_id}</Badge>
                        ) : (
                          <span className="text-muted-foreground/70">N/A</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {member.disabled_at ? (
                          <Badge variant="destructive">Disabled</Badge>
                        ) : (
                          <Badge variant="secondary">Active</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {member.primary_member_type ? (
                          <Badge variant="secondary">
                            {MEMBERSHIP_TYPE_LABELS[member.primary_member_type]}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground/70">N/A</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {member.membership_expires_at ? (
                          formatDate(member.membership_expires_at)
                        ) : (
                          <span className="text-muted-foreground/70">
                            {member.primary_member_type === 'LIFETIME'
                              ? 'Never'
                              : 'N/A'}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {member.current_posts && member.current_posts.length > 0 ? (
                          <span>{member.current_posts.join(', ')}</span>
                        ) : (
                          <span className="text-muted-foreground/70">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {member.email_verified_at ? (
                          <Badge variant="default">Yes</Badge>
                        ) : (
                          <Badge variant="secondary">No</Badge>
                        )}
                      </TableCell>
                      <TableCell>{formatDate(member.created_at)}</TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1"
                            onClick={(e) => handleEdit(e, member.id)}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </Button>
                          <DownloadFormButton source="member" id={member.id} compact className="h-8" />
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1"
                            disabled={togglingDisabledId === member.id}
                            onClick={(e) => handleToggleDisabled(e, member)}
                          >
                            {togglingDisabledId === member.id ? (
                              <span className="animate-pulse">...</span>
                            ) : member.disabled_at ? (
                              <>
                                <UserCheck className="w-3.5 h-3.5" />
                                Enable
                              </>
                            ) : (
                              <>
                                <UserMinus className="w-3.5 h-3.5" />
                                Disable
                              </>
                            )}
                          </Button>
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
    </div>
  );
}
