import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FilePreview } from '@/components/FilePreview';
import { EditApplicationForm } from '@/components/applications/EditApplicationForm';
import { ApplicantMessagesCard } from '@/components/applications/ApplicantMessagesCard';
import { deliveryFailed, deliverySummary } from '@/components/applications/applicantMessages';
import { RejectApplicationDialog, type RejectOptions } from '@/components/applications/RejectApplicationDialog';
import { DownloadFormButton } from '@/components/membershipForm/DownloadFormButton';
import { apiClient } from '@/api/client';
import type { MembershipApplication } from '@/types/api';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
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
  STATUS_LABELS,
  MEMBERSHIP_TYPE_LABELS,
  GENDER_LABELS,
  STUDENTSHIP_PROOF_TYPE_LABELS,
} from '@/lib/constants';
import { formatDate, formatCurrency, formatPhoneNumber } from '@/lib/format';
import { handleApiError } from '@/lib/errorHandler';
import { toast } from 'sonner';
import { useBackTo } from '@/lib/backNavigation';

export function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const backToList = useBackTo('/applications');
  const [application, setApplication] = useState<MembershipApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [messagesKey, setMessagesKey] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    action: 'approve' | null;
  }>({
    open: false,
    action: null,
  });

  useEffect(() => {
    setIsEditing(false);
    loadApplication();
  }, [id]);

  const loadApplication = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.getApplication(Number(id));
      setApplication(response.data);
    } catch (err) {
      const errorMessage = handleApiError(err);
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!id) return;
    setActionLoading(true);
    try {
      const response = await apiClient.approveApplication(Number(id));
      toast.success(
        `Application approved! User created with member ID: ${response.user.member_id}`
      );
      loadApplication();
    } catch (err) {
      const errorMessage = handleApiError(err);
      toast.error(errorMessage);
    } finally {
      setActionLoading(false);
      setConfirmDialog({ open: false, action: null });
    }
  };

  const handleReject = async (options: RejectOptions) => {
    if (!id) return;
    setActionLoading(true);
    try {
      const response = await apiClient.rejectApplication(Number(id), options);
      const sent = response.applicant_message;
      if (sent) {
        (deliveryFailed(sent) ? toast.warning : toast.success)(`Application rejected. ${deliverySummary(sent)}.`);
      } else {
        toast.success('Application rejected. The applicant was not messaged.');
      }
      setRejectOpen(false);
      setMessagesKey((k) => k + 1);
      loadApplication();
    } catch (err) {
      const errorMessage = handleApiError(err);
      toast.error(errorMessage);
    } finally {
      setActionLoading(false);
    }
  };

  const isMobileViewport = () =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches;

  const handleApproveClick = () => {
    if (!application) return;
    if (isMobileViewport()) {
      const msg = `Approve application for ${application.full_name}? This will create a user account and send credentials via email.`;
      if (window.confirm(msg)) handleApprove();
    } else {
      setConfirmDialog({ open: true, action: 'approve' });
    }
  };

  const handleRejectClick = () => {
    if (!application) return;
    setRejectOpen(true);
  };

  const getStatusBadgeVariant = (status: string) => {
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-4 border-border border-t-blue-600 rounded-full animate-spin" />
          <div className="text-lg">Loading application details...</div>
        </div>
      </div>
    );
  }

  if (error || !application) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Error</CardTitle>
          <CardDescription>{error || 'Application not found'}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Button onClick={backToList}>Back to List</Button>
            <Button variant="outline" onClick={loadApplication}>
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl xl:text-3xl font-bold">Application #{application.id}</h1>
          <p className="text-muted-foreground mt-1">
            <Link to="/applications" onClick={backToList} className="text-primary hover:underline">
              ← Back to applications
            </Link>
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-4">
          <Badge variant={getStatusBadgeVariant(application.status)}>
            {STATUS_LABELS[application.status]}
          </Badge>
          {!isEditing && (
            <DownloadFormButton source="application" id={application.id} size="default" />
          )}
          {application.status === 'APPROVED' &&
            (application.member_user_id ? (
              <Button variant="outline" asChild>
                <Link to={`/members/${application.member_user_id}`}>View / edit member</Link>
              </Button>
            ) : (
              <span className="text-sm text-muted-foreground">
                Approved: edit this person on the Members page
              </span>
            ))}
          {application.status !== 'APPROVED' && !isEditing && (
            <Button variant="outline" onClick={() => setIsEditing(true)} disabled={actionLoading}>
              Edit
            </Button>
          )}
          {application.status === 'PENDING' && !isEditing && (
            <div className="flex gap-2">
              <Button
                onClick={handleApproveClick}
                disabled={actionLoading}
              >
                {actionLoading ? 'Processing...' : 'Approve'}
              </Button>
              <Button
                variant="destructive"
                onClick={handleRejectClick}
                disabled={actionLoading}
              >
                {actionLoading ? 'Processing...' : 'Reject'}
              </Button>
            </div>
          )}
        </div>
      </div>

      {isEditing ? (
        <EditApplicationForm
          application={application}
          onCancel={() => setIsEditing(false)}
          onSaved={(updated) => {
            setApplication(updated);
            setIsEditing(false);
          }}
        />
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Personal Information */}
        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Full Name</p>
              <p className="text-base">{application.full_name}</p>
            </div>
            {application.name_bangla && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Name (Bangla)</p>
                <p className="text-base">{application.name_bangla}</p>
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-muted-foreground">Gender</p>
              <p className="text-base">
                {application.gender ? GENDER_LABELS[application.gender] : 'N/A'}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Email</p>
              <p className="text-base">{application.email || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Mobile Number</p>
              <p className="text-base">{formatPhoneNumber(application.mobile_number)}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Lives Abroad</p>
              <p className="text-base">
                {application.lives_abroad ? 'Yes (email only, no SMS)' : 'No'}
              </p>
            </div>
            {application.lives_abroad && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Foreign Number</p>
                <p className="text-base">{application.foreign_phone || 'N/A'}</p>
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-muted-foreground">Blood Group</p>
              <p className="text-base">{application.blood_group || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">T-Shirt Size</p>
              <p className="text-base">{application.t_shirt_size || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Comments / Extra Information</p>
              <p className="text-base whitespace-pre-line">{application.comments || 'N/A'}</p>
            </div>
            {application.photo && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Photo</p>
                <div className="mt-2">
                  <FilePreview src={application.photo} alt="Photo" className="max-w-xs" />
                </div>
              </div>
            )}
            {application.signature && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Signature</p>
                <div className="mt-2">
                  <FilePreview src={application.signature} alt="Signature" className="max-w-xs" />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Family Information */}
        <Card>
          <CardHeader>
            <CardTitle>Family Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {application.father_name && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Father's Name</p>
                <p className="text-base">{application.father_name}</p>
              </div>
            )}
            {application.mother_name && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Mother's Name</p>
                <p className="text-base">{application.mother_name}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Educational Information */}
        <Card>
          <CardHeader>
            <CardTitle>Educational Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {application.jsc_year && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">JSC Year</p>
                <p className="text-base">{application.jsc_year}</p>
              </div>
            )}
            {application.ssc_year && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">SSC Year</p>
                <p className="text-base">{application.ssc_year}</p>
              </div>
            )}
            {application.highest_educational_degree && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Highest Educational Degree
                </p>
                <p className="text-base">{application.highest_educational_degree}</p>
              </div>
            )}
            {application.studentship_proof_type && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Studentship Proof Type
                </p>
                <p className="text-base">
                  {STUDENTSHIP_PROOF_TYPE_LABELS[application.studentship_proof_type] ??
                    application.studentship_proof_type}
                </p>
              </div>
            )}
            {application.studentship_proof_file && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Studentship Proof File
                </p>
                <div className="mt-2">
                  <FilePreview src={application.studentship_proof_file} alt="Studentship Proof" className="max-w-xs" />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Address Information */}
        <Card>
          <CardHeader>
            <CardTitle>Address Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {application.present_address && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Present Address</p>
                <p className="text-base">{application.present_address}</p>
              </div>
            )}
            {application.permanent_address && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Permanent Address</p>
                <p className="text-base">{application.permanent_address}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Professional Information */}
        <Card>
          <CardHeader>
            <CardTitle>Professional Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {application.profession && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Profession</p>
                <p className="text-base">{application.profession}</p>
              </div>
            )}
            {application.designation && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Designation</p>
                <p className="text-base">{application.designation}</p>
              </div>
            )}
            {application.institute_name && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Institute Name</p>
                <p className="text-base">{application.institute_name}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Membership & Payment Information */}
        <Card>
          <CardHeader>
            <CardTitle>Membership & Payment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Membership Type</p>
              <p className="text-base">
                {MEMBERSHIP_TYPE_LABELS[application.membership_type]}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Entry Fee</p>
              <p className="text-base">
                {formatCurrency(application.entry_fee)}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Yearly Fee</p>
              <p className="text-base">{formatCurrency(application.yearly_fee)}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Payment Years</p>
              <p className="text-base">
                {typeof application.payment_years === 'string' &&
                application.payment_years.toLowerCase() === 'lifetime'
                  ? 'Lifetime'
                  : application.payment_years}
              </p>
            </div>
            <div className="pt-2 border-t border-border">
              <p className="text-sm font-medium text-muted-foreground">Membership Fee</p>
              <p className="text-base">
                {typeof application.payment_years === 'string' &&
                application.payment_years.toLowerCase() === 'lifetime' ? (
                  <>
                    {formatCurrency(application.yearly_fee)} (Lifetime)
                  </>
                ) : (
                  <>
                    {formatCurrency(application.yearly_fee)} × {application.payment_years} ={' '}
                    {formatCurrency(application.total_paid_amount)}
                  </>
                )}
              </p>
            </div>
            <div className="pt-2 border-t border-border">
              <p className="text-sm font-medium text-muted-foreground">Total Paid Amount</p>
              <p className="text-lg font-semibold">
                {formatCurrency(application.total_paid_amount)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                (Entry fee is shown separately and not included in this total)
              </p>
            </div>
            {application.receipt_file && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Receipt File</p>
                <div className="mt-2">
                  <FilePreview src={application.receipt_file} alt="Receipt" className="max-w-xs" />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Application Status */}
        <Card>
          <CardHeader>
            <CardTitle>Application Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Status</p>
              <Badge variant={getStatusBadgeVariant(application.status)}>
                {STATUS_LABELS[application.status]}
              </Badge>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Created At</p>
              <p className="text-base">{formatDate(application.created_at)}</p>
            </div>
            {application.approved_at && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Approved At</p>
                <p className="text-base">{formatDate(application.approved_at)}</p>
              </div>
            )}
            {application.updated_at && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Last Updated</p>
                <p className="text-base">{formatDate(application.updated_at)}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <ApplicantMessagesCard application={application} refreshKey={messagesKey} />
      </div>
      )}

      <RejectApplicationDialog
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        applicantName={application.full_name}
        busy={actionLoading}
        onConfirm={handleReject}
      />

      <AlertDialog
        open={confirmDialog.open}
        onOpenChange={(open) =>
          setConfirmDialog((prev) => ({ ...prev, open }))
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve Application</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to approve this application for{' '}
              <strong>{application.full_name}</strong>? This action will create a user account and
              send credentials via email.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleApprove}>Approve</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
