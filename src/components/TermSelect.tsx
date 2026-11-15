import type { CommitteeTerm } from '@/types/api';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { todayIso } from '@/lib/committeeTerms';

interface TermSelectProps {
  terms: CommitteeTerm[];
  value: number | null;
  onChange: (termId: number | null) => void;
  /** Adds an "All terms" option that selects null. */
  allowAll?: boolean;
  className?: string;
}

/** Picks a committee term; labels the current and upcoming ones. */
export function TermSelect({ terms, value, onChange, allowAll = false, className }: TermSelectProps) {
  const today = todayIso();

  return (
    <div className={className ?? 'w-56'}>
      <Select
        value={value == null ? 'all' : String(value)}
        onValueChange={(v) => onChange(v === 'all' ? null : Number(v))}
      >
        <SelectTrigger aria-label="Committee term">
          <SelectValue placeholder="Select a term" />
        </SelectTrigger>
        <SelectContent>
          {allowAll && <SelectItem value="all">All terms</SelectItem>}
          {terms.map((term) => (
            <SelectItem key={term.id} value={String(term.id)}>
              {term.label}
              {term.is_current ? ' (current)' : term.starts_on > today ? ' (upcoming)' : ''}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
