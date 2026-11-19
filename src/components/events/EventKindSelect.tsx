import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { EVENT_KINDS } from '@/lib/constants';
import type { EventKind } from '@/types/api';

interface EventKindSelectProps {
  value: EventKind | '';
  onChange: (kind: EventKind) => void;
}

/** Event kind, grouped by the registration form it gives (gathering or competition). */
export function EventKindSelect({ value, onChange }: EventKindSelectProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor="kind">Event kind *</Label>
      <Select value={value} onValueChange={(v) => onChange(v as EventKind)}>
        <SelectTrigger id="kind">
          <SelectValue placeholder="Choose the kind of event" />
        </SelectTrigger>
        <SelectContent>
          {(['Gathering', 'Competition'] as const).map((group) => (
            <SelectGroup key={group}>
              <SelectLabel>{group}</SelectLabel>
              {EVENT_KINDS.filter((k) => k.group === group).map((k) => (
                <SelectItem key={k.value} value={k.value}>
                  {k.label}
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>
      <p className="text-xs text-muted-foreground">
        Gatherings ask for SSC/JSC batch and occupation; competitions ask for team / institute
        name and total team members.
      </p>
    </div>
  );
}
