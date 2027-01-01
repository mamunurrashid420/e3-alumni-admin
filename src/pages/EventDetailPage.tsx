import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useEvent } from '@/hooks/useEvent';
import { useEventRegistrations } from '@/hooks/useEventRegistrations';
import { Button } from '@/components/ui/button';
import { ExportExcelButton } from '@/components/ExportExcelButton';
import { endpoints } from '@/api/endpoints';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDateTime } from '@/lib/format';
import { feeBreakdown, formatTaka } from '@/lib/eventFees';
import { generateEventCard } from '@/lib/eventCardGenerator';
import { generateSouvenir } from '@/lib/souvenirGenerator';
import { handleApiError } from '@/lib/errorHandler';
import { toast } from 'sonner';
import { Calendar, MapPin, Pencil, ArrowLeft, IdCard, Loader2, BookOpen } from 'lucide-react';
import { PhotoViewer } from '@/components/PhotoViewer';
import { FilePreview } from '@/components/FilePreview';
import { FileThumbnail } from '@/components/FileThumbnail';
import { RegistrationReview } from '@/components/events/RegistrationReview';
import { RegistrationStatusBadge } from '@/components/events/RegistrationStatusBadge';
import type { EventRegistration, EventRegistrationStatus } from '@/types/api';
import { useBackTo } from '@/lib/backNavigation';

const STATUS_FILTERS: { value: EventRegistrationStatus | undefined; label: string }[] = [
  { value: undefined, label: 'All' },
  { value: 'PENDING', label: 'Waiting' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
];

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const backToList = useBackTo('/events');
  const eventId = id ? parseInt(id, 10) : null;
  const [registrationsPage, setRegistrationsPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<EventRegistrationStatus | undefined>();
  const { event, loading, error, refetchEvent } = useEvent(eventId);
  const {
    registrations,
    loading: registrationsLoading,
    pagination,
    statusCounts,
    refetch: refetchRegistrations,
  } = useEventRegistrations(eventId, registrationsPage, statusFilter);

  // Deciding the last registration on the last page of a filter empties that page: step back to one that exists.
  const lastPage = pagination?.last_page;
  useEffect(() => {
    if (lastPage != null) setRegistrationsPage((page) => Math.min(page, Math.max(1, lastPage)));
  }, [lastPage]);

  const [photoViewerOpen, setPhotoViewerOpen] = useState(false);
  const [photoViewerSrc, setPhotoViewerSrc] = useState<string | null>(null);
  const [photoViewerAlt, setPhotoViewerAlt] = useState('');
  const [selectedRegistration, setSelectedRegistration] =
    useState<EventRegistration | null>(null);
  const [downloadingCardId, setDownloadingCardId] = useState<number | null>(null);

  const downloadEventCard = async (registrationId: number) => {
    if (eventId == null || downloadingCardId != null) return;
    setDownloadingCardId(registrationId);
    try {
      await generateEventCard(eventId, registrationId);
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setDownloadingCardId(null);
    }
  };

  const [downloadingSouvenirId, setDownloadingSouvenirId] = useState<number | null>(null);

  const downloadSouvenir = async (reg: EventRegistration, eventTitle: string) => {
    if (eventId == null || downloadingSouvenirId != null) return;
    setDownloadingSouvenirId(reg.id);
    try {
      await generateSouvenir(eventId, eventTitle, reg);
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setDownloadingSouvenirId(null);
    }
  };

  if (eventId == null || Number.isNaN(eventId)) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-muted-foreground">Invalid event ID.</p>
          <Button variant="link" onClick={backToList}>
            Back to events
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (loading && !event) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-4 border-border border-t-blue-600 rounded-full animate-spin" />
          <div className="text-lg">Loading...</div>
        </div>
      </div>
    );
  }

  if (error && !event) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Error</CardTitle>
          <CardDescription>{error}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => refetchEvent()}>Retry</Button>
          <Button variant="outline" className="ml-2" onClick={backToList}>
            Back to events
          </Button>
        </CardContent>
      </Card>
    );
  }

  const teamLabel = event?.team_label || 'Team';

  if (!event) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-muted-foreground">Event not found.</p>
          <Button variant="link" onClick={backToList}>
            Back to events
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={backToList}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <h1 className="text-2xl xl:text-3xl font-bold">{event.title}</h1>
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
            {event.kind_label}
          </span>
        </div>
        <Button onClick={() => navigate(`/events/${event.id}/edit`)}>
          <Pencil className="w-4 h-4 mr-2" />
          Edit
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
          <CardDescription>Event information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {event.cover_photo && (
            <button
              type="button"
              onClick={() => {
                setPhotoViewerSrc(event.cover_photo ?? null);
                setPhotoViewerAlt(event.title);
                setPhotoViewerOpen(true);
              }}
              className="block w-full max-w-md rounded-lg overflow-hidden text-left"
            >
              <img
                src={event.cover_photo}
                alt={event.title}
                className="w-full max-w-md h-48 object-cover rounded-lg cursor-pointer hover:opacity-95"
              />
            </button>
          )}
          <PhotoViewer
            open={photoViewerOpen}
            onOpenChange={setPhotoViewerOpen}
            src={photoViewerSrc}
            alt={photoViewerAlt}
          />
          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              {formatDateTime(event.event_at)} · Reg: {formatDateTime(event.registration_opens_at)} – {formatDateTime(event.registration_closes_at)}
            </span>
            {event.location && (
              <span className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                {event.location}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Status: <span className="font-medium text-foreground/80">{event.status}</span>
            {event.registration_count != null && (
              <> · {event.registration_count} registered</>
            )}
          </p>
          {event.description && (
            <div className="prose prose-sm max-w-none">
              <p className="whitespace-pre-wrap text-foreground/80">{event.description}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {event.photos && event.photos.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Gallery</CardTitle>
            <CardDescription>Event photos</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {event.photos.map((photo) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => {
                    setPhotoViewerSrc(photo.url);
                    setPhotoViewerAlt('');
                    setPhotoViewerOpen(true);
                  }}
                  className="w-full rounded-lg overflow-hidden text-left"
                >
                  <img
                    src={photo.url}
                    alt=""
                    className="w-full h-40 object-cover rounded-lg cursor-pointer hover:opacity-95"
                  />
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Registrations</CardTitle>
              <CardDescription>
                {pagination
                  ? `Showing ${pagination.from} to ${pagination.to} of ${pagination.total} registered`
                  : event.registration_count != null
                    ? `${event.registration_count} registered`
                    : 'Event registrations'}
              </CardDescription>
            </div>
            {event.registration_count != null && event.registration_count > 0 && (
              <div className="flex flex-wrap justify-end gap-2 shrink-0">
                <ExportExcelButton
                  size="sm"
                  endpoint={endpoints.exports.eventRegistrations(event.id)}
                  filePrefix={`event-${event.id}-registrations`}
                />
                <ExportExcelButton
                  size="sm"
                  label="Souvenir Excel"
                  endpoint={endpoints.exports.eventSouvenir(event.id)}
                  filePrefix={`event-${event.id}-souvenir`}
                />
                <Button asChild size="sm" variant="outline">
                  <Link to={`/events/${event.id}/souvenir-book`}>
                    <BookOpen className="mr-2 h-4 w-4" />
                    Souvenir book
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {statusCounts && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
              {STATUS_FILTERS.map(({ value, label }) => (
                <Button
                  key={label}
                  size="sm"
                  variant={statusFilter === value ? 'default' : 'outline'}
                  aria-pressed={statusFilter === value}
                  onClick={() => {
                    setStatusFilter(value);
                    setRegistrationsPage(1);
                  }}
                >
                  {label} ({value ? statusCounts[value] : statusCounts.PENDING + statusCounts.APPROVED + statusCounts.REJECTED})
                </Button>
              ))}
            </div>
          )}
          {registrationsLoading && registrations.length === 0 ? (
            <p className="text-muted-foreground text-sm">Loading registrations...</p>
          ) : registrations.length === 0 ? (
            <p className="text-muted-foreground text-sm">{statusFilter ? 'No registrations with this status.' : 'No registrations yet.'}</p>
          ) : (
            <>
              <div className="rounded-md border overflow-x-auto max-w-full">
                <Table className="table-fixed min-w-[1460px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[64px] min-w-0">Photo</TableHead>
                      <TableHead className="w-[104px] min-w-0">Status</TableHead>
                      <TableHead className="w-[9%] min-w-0">Name</TableHead>
                      <TableHead className="w-[8%] min-w-0">Type</TableHead>
                      <TableHead className="w-[7%] min-w-0">Member ID</TableHead>
                      <TableHead className="w-[11%] min-w-0">Email</TableHead>
                      <TableHead className="w-[8%] min-w-0">Phone</TableHead>
                      <TableHead className="w-[11%] min-w-0">Permanent address</TableHead>
                      <TableHead className="w-[6%] min-w-0">
                        {event.is_competition ? teamLabel : 'SSC/JSC batch'}
                      </TableHead>
                      <TableHead className="w-[8%] min-w-0">Fees</TableHead>
                      <TableHead className="w-[9%] min-w-0">Guest details</TableHead>
                      <TableHead className="w-[5%] min-w-0 text-right">Total</TableHead>
                      <TableHead className="w-[7%] min-w-0">Payment</TableHead>
                      <TableHead className="w-[9%] min-w-0">Notes</TableHead>
                      <TableHead className="w-[9%] min-w-0">Registered at</TableHead>
                      <TableHead className="w-[5%] min-w-0">Card</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {registrations.map((reg) => {
                      const name = reg.name ?? reg.user?.name ?? '—';
                      const email = reg.email ?? reg.user?.email ?? '—';
                      const phone = reg.phone ?? reg.user?.phone ?? '—';
                      const address = reg.address ?? '—';
                      const guestDetails = reg.guest_details ?? '—';
                      const notes = reg.notes ?? '—';
                      return (
                        <TableRow
                          key={reg.id}
                          className="cursor-pointer hover:bg-muted/50"
                          onClick={() => setSelectedRegistration(reg)}
                        >
                          <TableCell className="min-w-0" onClick={(e) => e.stopPropagation()}>
                            {reg.photo_url ? (
                              <FileThumbnail src={reg.photo_url} alt={`Photo of ${name}`}>
                                —
                              </FileThumbnail>
                            ) : (
                              '—'
                            )}
                          </TableCell>
                          <TableCell className="min-w-0">
                            <RegistrationStatusBadge status={reg.status} />
                          </TableCell>
                          <TableCell className="min-w-0 truncate" title={name}>
                            {name}
                          </TableCell>
                          <TableCell className="min-w-0 truncate" title={reg.participant_type}>
                            {reg.participant_type}
                          </TableCell>
                          <TableCell className="min-w-0 truncate" title={reg.user?.member_id ?? undefined}>
                            {reg.user?.member_id ?? '—'}
                          </TableCell>
                          <TableCell className="min-w-0 truncate" title={email}>
                            {email}
                          </TableCell>
                          <TableCell className="min-w-0 truncate" title={phone}>
                            {phone}
                          </TableCell>
                          <TableCell className="min-w-0 truncate" title={address || undefined}>
                            {address || '—'}
                          </TableCell>
                          <TableCell
                            className="min-w-0 truncate"
                            title={(event.is_competition ? reg.team_name : reg.ssc_jsc) ?? undefined}
                          >
                            {(event.is_competition ? reg.team_name : reg.ssc_jsc) ?? '—'}
                          </TableCell>
                          <TableCell className="min-w-0 truncate" title={feeBreakdown(reg.fees)}>
                            {feeBreakdown(reg.fees)}
                          </TableCell>
                          <TableCell className="min-w-0 truncate" title={guestDetails || undefined}>
                            {guestDetails || '—'}
                          </TableCell>
                          <TableCell className="min-w-0 text-right whitespace-nowrap">
                            {reg.total_fees != null ? formatTaka(reg.total_fees) : '—'}
                          </TableCell>
                          <TableCell
                            className="min-w-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {reg.payment_document_url ? (
                              <FileThumbnail
                                src={reg.payment_document_url}
                                alt={`Payment document of ${name}`}
                              >
                                <a
                                  href={reg.payment_document_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-primary hover:underline truncate inline-block max-w-full"
                                  title="Open payment document"
                                >
                                  View
                                </a>
                              </FileThumbnail>
                            ) : (
                              '—'
                            )}
                          </TableCell>
                          <TableCell className="min-w-0 truncate" title={notes || undefined}>
                            {notes || '—'}
                          </TableCell>
                          <TableCell className="min-w-0 truncate" title={formatDateTime(reg.registered_at)}>
                            {formatDateTime(reg.registered_at)}
                          </TableCell>
                          <TableCell className="min-w-0" onClick={(e) => e.stopPropagation()}>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2"
                              disabled={downloadingCardId != null}
                              onClick={() => downloadEventCard(reg.id)}
                              title="Download event card (PDF)"
                              aria-label={`Download event card for ${name}`}
                            >
                              {downloadingCardId === reg.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <IdCard className="h-3.5 w-3.5" />
                              )}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="ml-1 h-7 px-2"
                              disabled={downloadingSouvenirId != null}
                              onClick={() => downloadSouvenir(reg, event.title)}
                              title="Download souvenir details (PDF)"
                              aria-label={`Download souvenir details for ${name}`}
                            >
                              {downloadingSouvenirId === reg.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <BookOpen className="h-3.5 w-3.5" />
                              )}
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
              {pagination && pagination.last_page > 1 && (
                <Pagination
                  pagination={pagination}
                  onPageChange={setRegistrationsPage}
                />
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={selectedRegistration != null}
        onOpenChange={(open) => !open && setSelectedRegistration(null)}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Registration details</DialogTitle>
          </DialogHeader>
          {selectedRegistration && (
            <>
              <RegistrationReview
                key={selectedRegistration.id}
                registration={selectedRegistration}
                onReviewed={(updated) => {
                  // The answer can take seconds (SMS and email): leave the dialog alone if it was closed or shows someone else.
                  setSelectedRegistration((current) => (current?.id === updated.id ? updated : current));
                  refetchRegistrations();
                }}
              />
              <RegistrationDetailContent
                reg={selectedRegistration}
                isCompetition={event.is_competition}
                teamLabel={teamLabel}
              />
              <div className="flex justify-end pt-2">
                <Button
                  variant="outline"
                  disabled={downloadingCardId != null}
                  onClick={() => downloadEventCard(selectedRegistration.id)}
                >
                  {downloadingCardId === selectedRegistration.id ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <IdCard className="mr-2 h-4 w-4" />
                  )}
                  Download event card
                </Button>
                <Button
                  variant="outline"
                  className="ml-2"
                  disabled={downloadingSouvenirId != null}
                  onClick={() => downloadSouvenir(selectedRegistration, event.title)}
                >
                  {downloadingSouvenirId === selectedRegistration.id ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <BookOpen className="mr-2 h-4 w-4" />
                  )}
                  Download souvenir details
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RegistrationDetailContent({
  reg,
  isCompetition,
  teamLabel,
}: {
  reg: EventRegistration;
  isCompetition: boolean;
  teamLabel: string;
}) {
  const name = reg.name ?? reg.user?.name ?? '—';
  const email = reg.email ?? reg.user?.email ?? '—';
  const phone = reg.phone ?? reg.user?.phone ?? '—';
  return (
    <dl className="grid gap-3 text-sm sm:grid-cols-[auto_1fr]">
      <DetailRow label="Photo" value={<Photo src={reg.photo_url} alt={`Photo of ${name}`} />} />
      <DetailRow label="Registered as" value={reg.participant_type} />
      <DetailRow label={isCompetition ? `Name (${teamLabel} leader)` : 'Name'} value={name} />
      <DetailRow label="Member ID" value={reg.user?.member_id ?? '—'} />
      <DetailRow label="Email" value={email} />
      <DetailRow label="Phone" value={phone} />
      <DetailRow label="Father's name" value={reg.father_name ?? '—'} />
      <DetailRow label="Gender" value={reg.gender ?? '—'} />
      <DetailRow label="Permanent address" value={reg.address ?? '—'} />
      {(!isCompetition || reg.ssc_jsc) && (
        <DetailRow label="SSC/JSC batch" value={reg.ssc_jsc ?? '—'} />
      )}
      {(!isCompetition || reg.occupation) && (
        <DetailRow label="Occupation" value={reg.occupation ?? '—'} />
      )}
      {(!isCompetition || reg.workplace) && (
        <DetailRow label="Institute / Workplace" value={reg.workplace ?? '—'} />
      )}
      {(isCompetition || reg.team_name) && (
        <DetailRow label={`${teamLabel} name`} value={reg.team_name ?? '—'} />
      )}
      {(isCompetition || reg.institute_name) && (
        <DetailRow label="Institute" value={reg.institute_name ?? '—'} />
      )}
      {(isCompetition || reg.team_member_count != null) && (
        <DetailRow
          label="People, with the leader"
          value={reg.team_member_count != null ? String(reg.team_member_count) : '—'}
        />
      )}
      {reg.team_members && reg.team_members.length > 0 && (
        <DetailRow
          label={`${teamLabel} members`}
          value={
            <ol className="list-decimal space-y-1 pl-5" start={2}>
              {reg.team_members.map((member, i) => (
                <li key={i}>
                  {[
                    member.name,
                    member.phone,
                    member.father_name && `Father: ${member.father_name}`,
                    member.email,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </li>
              ))}
            </ol>
          }
        />
      )}
      {(isCompetition || reg.team_photo_url) && (
        <DetailRow label={`${teamLabel} photo`} value={<Photo src={reg.team_photo_url} alt={`${teamLabel} photo`} />} />
      )}
      {(isCompetition || reg.institute_photo_url) && (
        <DetailRow label="Institute photo" value={<Photo src={reg.institute_photo_url} alt="Institute photo" />} />
      )}
      <DetailRow
        label="Fees"
        value={
          reg.fees && reg.fees.length > 0
            ? reg.fees
                .map((line) => `${line.name} ×${line.count} @ ${formatTaka(line.amount)} = ${formatTaka(line.subtotal)}`)
                .join('; ')
            : '—'
        }
      />
      <DetailRow
        label="Total"
        value={reg.total_fees != null ? formatTaka(reg.total_fees) : '—'}
      />
      <DetailRow label="Guest details" value={reg.guest_details ?? '—'} />
      <DetailRow
        label="Payment"
        value={
          reg.payment_document_url ? (
            <FilePreview src={reg.payment_document_url} alt="Payment document" className="max-h-80 max-w-[min(20rem,100%)]" />
          ) : (
            '—'
          )
        }
      />
      <DetailRow label="Notes" value={reg.notes ?? '—'} />
      <DetailRow label="Registered at" value={formatDateTime(reg.registered_at)} />
    </dl>
  );
}

function Photo({ src, alt }: { src: string | null; alt: string }) {
  return src ? <FilePreview src={src} alt={alt} className="max-h-48 max-w-[min(16rem,100%)]" /> : <>—</>;
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <>
      <dt className="font-medium text-muted-foreground">{label}</dt>
      <dd className="break-words">{value}</dd>
    </>
  );
}
