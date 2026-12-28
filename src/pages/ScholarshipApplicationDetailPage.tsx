import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiClient } from '@/api/client';
import type { ScholarshipApplication } from '@/types/api';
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
import { STATUS_LABELS } from '@/lib/constants';
import { formatDate } from '@/lib/format';
import { handleApiError } from '@/lib/errorHandler';
import { toast } from 'sonner';
import { formatDmy, formatRollNumber } from '@/lib/admitCardDefaults';
import { generateAdmitCard } from '@/lib/admitCardGenerator';
import { generateScholarshipCertificate } from '@/lib/scholarshipCertificateGenerator';
import { MarkWinnerDialog } from '@/components/scholarship/MarkWinnerDialog';
import { useBackTo } from '@/lib/backNavigation';

const GENDER_LABELS = { MALE: 'Male', FEMALE: 'Female', OTHER: 'Other' } as const;

export function ScholarshipApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const backToList = useBackTo('/scholarship-applications');
  const [application, setApplication] = useState<ScholarshipApplication | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    action: 'approve' | 'reject' | null;
  }>({ open: false, action: null });
  const [rejectReason, setRejectReason] = useState('');
  const [downloading, setDownloading] = useState<'admit' | 'certificate' | null>(null);

  const downloadAdmitCard = async () => {
    if (!application) return;
    setDownloading('admit');
    try {
      await generateAdmitCard(application.id);
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setDownloading(null);
    }
  };

  const sendAdmitCardSms = async () => {
    if (!application) return;
    setActionLoading(true);
    try {
      const response = await apiClient.sendAdmitCardSms(application.id);
      setApplication(response.data);
      if (response.sms_status === 'SENT') {
        toast.success(`Admit card SMS sent to ${application.applicant_phone}`);
      } else {
        toast.error(response.message);
      }
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setActionLoading(false);
      setSmsDialogOpen(false);
    }
  };

  const [smsDialogOpen, setSmsDialogOpen] = useState(false);
  const [winnerDialogOpen, setWinnerDialogOpen] = useState(false);
  const [removeWinnerOpen, setRemoveWinnerOpen] = useState(false);

  const downloadCertificate = async () => {
    if (!application?.scholarship) return;
    setDownloading('certificate');
    try {
      await generateScholarshipCertificate(application, application.scholarship);
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setDownloading(null);
    }
  };

  const removeWinner = async () => {
    if (!application) return;
    setActionLoading(true);
    try {
      const response = await apiClient.unmarkScholarshipWinner(application.id);
      setApplication(response.data);
      toast.success('Winner removed');
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setActionLoading(false);
      setRemoveWinnerOpen(false);
    }
  };

  useEffect(() => {
    loadApplication();
  }, [id]);

  const loadApplication = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.getScholarshipApplication(Number(id));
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
      const response = await apiClient.approveScholarshipApplication(Number(id));
      if (response.sms_status === 'FAILED') {
        toast.warning('Application approved, but the admit card SMS was not sent. Use “Send admit card SMS” to try again.');
      } else {
        toast.success(
          response.sms_status === 'SENT'
            ? 'Application approved and admit card SMS sent'
            : 'Application approved successfully'
        );
      }
      loadApplication();
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setActionLoading(false);
      setConfirmDialog({ open: false, action: null });
    }
  };

  const handleReject = async () => {
    if (!id) return;
    setActionLoading(true);
    try {
      await apiClient.rejectScholarshipApplication(Number(id), rejectReason);
      toast.success('Application rejected successfully');
      loadApplication();
      setRejectReason('');
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setActionLoading(false);
      setConfirmDialog({ open: false, action: null });
    }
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
            <Button onClick={backToList}>
              Back to List
            </Button>
            <Button variant="outline" onClick={loadApplication}>
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const canPrintAdmitCard =
    application.status === 'APPROVED' &&
    application.scholarship?.has_admit_card === true &&
    application.roll_number != null;
  // Winner controls stay available even if the exam is switched off later, so a winner can
  // still be printed or taken off the public holders list.
  const isWinner = application.status === 'APPROVED' && !!application.scholarship_grade;

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl xl:text-3xl font-bold">Scholarship Application #{application.id}</h1>
          <p className="text-muted-foreground mt-1">
            <Link
              to="/scholarship-applications"
              onClick={backToList}
              className="text-primary hover:underline"
            >
              ← Back to applications
            </Link>
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Badge variant={getStatusBadgeVariant(application.status)}>
            {STATUS_LABELS[application.status]}
          </Badge>
          {canPrintAdmitCard && (
            <Button variant="outline" onClick={downloadAdmitCard} disabled={downloading !== null}>
              {downloading === 'admit' ? 'Preparing…' : 'Download admit card'}
            </Button>
          )}
          {canPrintAdmitCard && (
            <Button variant="outline" onClick={() => setSmsDialogOpen(true)} disabled={actionLoading}>
              Send admit card SMS
            </Button>
          )}
          {isWinner && (
            <Button variant="outline" onClick={downloadCertificate} disabled={downloading !== null}>
              {downloading === 'certificate' ? 'Preparing…' : 'Download certificate'}
            </Button>
          )}
          {application.status === 'PENDING' && (
            <div className="flex gap-2">
              <Button
                onClick={() => setConfirmDialog({ open: true, action: 'approve' })}
                disabled={actionLoading}
              >
                {actionLoading ? 'Processing...' : 'Approve'}
              </Button>
              <Button
                variant="destructive"
                onClick={() => setConfirmDialog({ open: true, action: 'reject' })}
                disabled={actionLoading}
              >
                {actionLoading ? 'Processing...' : 'Reject'}
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Applicant Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Name</p>
              <p className="text-base">{application.applicant_name}</p>
            </div>
            {application.applicant_email && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Email</p>
                <p className="text-base">{application.applicant_email}</p>
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-muted-foreground">Phone</p>
              <p className="text-base">{application.applicant_phone}</p>
            </div>
            {application.applicant_address && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Address</p>
                <p className="text-base">{application.applicant_address}</p>
              </div>
            )}
            {application.class_or_grade && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Class / Grade</p>
                <p className="text-base">{application.class_or_grade}</p>
              </div>
            )}
            {application.school_name && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">School</p>
                <p className="text-base">{application.school_name}</p>
              </div>
            )}
            {application.eiin && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">EIIN</p>
                <p className="text-base">{application.eiin}</p>
              </div>
            )}
            {application.father_name && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Father&apos;s name</p>
                <p className="text-base">{application.father_name}</p>
              </div>
            )}
            {application.mother_name && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Mother&apos;s name</p>
                <p className="text-base">{application.mother_name}</p>
              </div>
            )}
            {application.parent_or_guardian_name && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Parent / Guardian</p>
                <p className="text-base">{application.parent_or_guardian_name}</p>
              </div>
            )}
            {application.date_of_birth && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Date of birth</p>
                <p className="text-base">{formatDmy(application.date_of_birth)}</p>
              </div>
            )}
            {application.gender && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Gender</p>
                <p className="text-base">{GENDER_LABELS[application.gender]}</p>
              </div>
            )}
            {application.photo && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Photo</p>
                <a href={application.photo} target="_blank" rel="noopener noreferrer">
                  <img
                    src={application.photo}
                    alt={`Photo of ${application.applicant_name}`}
                    className="mt-1 h-28 w-24 rounded border object-cover"
                  />
                </a>
              </div>
            )}
            {application.statement && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Statement</p>
                <p className="text-base whitespace-pre-wrap">{application.statement}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Scholarship & Documents</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Scholarship</p>
              <p className="text-base">
                {application.scholarship?.title ?? `#${application.scholarship_id}`}
              </p>
              {application.scholarship?.category && (
                <p className="text-sm text-muted-foreground">{application.scholarship.category}</p>
              )}
            </div>
            {application.scholarship?.has_admit_card && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Roll No.</p>
                <p className="text-base">
                  {application.roll_number != null ? formatRollNumber(application.roll_number) : '— (given on approval)'}
                </p>
              </div>
            )}
            {canPrintAdmitCard && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Admit card SMS</p>
                <p className="text-base">
                  {application.admit_card_sms_sent_at
                    ? `Last sent ${formatDate(application.admit_card_sms_sent_at)}`
                    : 'Not sent yet'}
                </p>
              </div>
            )}
            {(canPrintAdmitCard || isWinner) && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Scholarship result</p>
                {application.scholarship_grade ? (
                  <p className="text-base">
                    Winner — {application.scholarship_grade}
                    {application.certificate_serial != null && (
                      <span className="text-muted-foreground"> (Sl. No. {formatRollNumber(application.certificate_serial)})</span>
                    )}
                  </p>
                ) : (
                  <p className="text-base text-muted-foreground">Not marked as a winner</p>
                )}
                <div className="mt-2 flex flex-wrap gap-2">
                  {canPrintAdmitCard && (
                    <Button size="sm" variant="outline" onClick={() => setWinnerDialogOpen(true)}>
                      {application.scholarship_grade ? 'Change grade' : 'Mark as winner'}
                    </Button>
                  )}
                  {application.scholarship_grade && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setRemoveWinnerOpen(true)}
                      disabled={actionLoading}
                    >
                      Remove winner
                    </Button>
                  )}
                </div>
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-muted-foreground">Applied at</p>
              <p className="text-base">{formatDate(application.created_at)}</p>
            </div>
            {application.academic_proof_file && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Academic proof</p>
                <a
                  href={application.academic_proof_file}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  View file
                </a>
              </div>
            )}
            {application.other_document_file && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Other document</p>
                <a
                  href={application.other_document_file}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  View file
                </a>
              </div>
            )}
            {application.applicant_signature && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Applicant signature</p>
                <a
                  href={application.applicant_signature}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  View file
                </a>
              </div>
            )}
            {application.status === 'REJECTED' && application.rejected_reason && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Rejection reason</p>
                <p className="text-base">{application.rejected_reason}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {canPrintAdmitCard && (
        <MarkWinnerDialog
          key={`${application.id}-${application.scholarship_grade ?? ''}`}
          application={application}
          open={winnerDialogOpen}
          onOpenChange={setWinnerDialogOpen}
          onSaved={setApplication}
        />
      )}

      <AlertDialog open={smsDialogOpen} onOpenChange={setSmsDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Send admit card SMS</AlertDialogTitle>
            <AlertDialogDescription>
              This texts the roll number and a private admit card link to {application.applicant_phone}. Anyone with the
              link can download the card.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={sendAdmitCardSms} disabled={actionLoading}>
              {actionLoading ? 'Sending...' : 'Send SMS'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={removeWinnerOpen} onOpenChange={setRemoveWinnerOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove winner</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the grade and takes the student off the public scholarship holders list. The certificate
              serial number is kept and reused if you mark them again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={removeWinner} disabled={actionLoading}>
              {actionLoading ? 'Removing...' : 'Remove'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={confirmDialog.open && confirmDialog.action === 'approve'}
        onOpenChange={(open) => !open && setConfirmDialog({ open: false, action: null })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve application</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to approve this scholarship application?
              {application.scholarship?.has_admit_card &&
                ` An SMS with the roll number and admit card link will go to ${application.applicant_phone}.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleApprove} disabled={actionLoading}>
              {actionLoading ? 'Processing...' : 'Approve'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={confirmDialog.open && confirmDialog.action === 'reject'}
        onOpenChange={(open) => {
          if (!open) {
            setConfirmDialog({ open: false, action: null });
            setRejectReason('');
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject application</AlertDialogTitle>
            <AlertDialogDescription>
              Optionally provide a reason for rejection. The applicant may see this.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-2">
            <textarea
              className="flex min-h-[80px] w-full rounded-md border border-input bg-card px-3 py-2 text-sm"
              placeholder="Rejection reason (optional)"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleReject}
              className="bg-red-600 hover:bg-red-700"
              disabled={actionLoading}
            >
              {actionLoading ? 'Processing...' : 'Reject'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
