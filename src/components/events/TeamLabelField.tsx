import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EVENT_KINDS } from '@/lib/constants';
import type { EventKind } from '@/types/api';

interface TeamLabelFieldProps {
  kind: EventKind | '';
  value: string;
  onChange: (value: string) => void;
}

/** The word a competition uses instead of "Team"; hidden for gatherings. */
export function TeamLabelField({ kind, value, onChange }: TeamLabelFieldProps) {
  if (EVENT_KINDS.find((k) => k.value === kind)?.group !== 'Competition') return null;

  return (
    <div className="space-y-2">
      <Label htmlFor="team_label">Word for &quot;Team&quot;</Label>
      <Input
        id="team_label"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={30}
        placeholder="Team"
      />
      <p className="text-xs text-muted-foreground">
        The form uses this word, e.g. &quot;House&quot; gives House name and House photo. Leave empty
        for Team.
      </p>
    </div>
  );
}
