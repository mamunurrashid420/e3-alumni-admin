import { Badge } from '@/components/ui/badge';
import type { EventRegistrationStatus } from '@/types/api';

const LOOKS: Record<EventRegistrationStatus, { label: string; className: string }> = {
  PENDING: { label: 'Waiting', className: 'border-transparent bg-amber-100 text-amber-900 hover:bg-amber-100' },
  APPROVED: { label: 'Approved', className: 'border-transparent bg-green-100 text-green-900 hover:bg-green-100' },
  REJECTED: { label: 'Rejected', className: 'border-transparent bg-red-100 text-red-900 hover:bg-red-100' },
};

export function RegistrationStatusBadge({ status }: { status: EventRegistrationStatus }) {
  return <Badge className={LOOKS[status].className}>{LOOKS[status].label}</Badge>;
}
