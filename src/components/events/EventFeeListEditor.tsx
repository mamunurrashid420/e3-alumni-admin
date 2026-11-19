import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { EventFeeInput } from '@/types/api';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';

interface EventFeeListEditorProps {
  value: EventFeeInput[];
  onChange: (next: EventFeeInput[]) => void;
}

/**
 * Member and Guest rows (amount only, never removed) followed by the admin's extra rows
 * (name + amount, removable and reorderable). Row order is the order the public form shows.
 */
export function EventFeeListEditor({ value, onChange }: EventFeeListEditorProps) {
  const update = (index: number, patch: Partial<EventFeeInput>) => {
    onChange(value.map((fee, i) => (i === index ? { ...fee, ...patch } : fee)));
  };
  const remove = (index: number) => onChange(value.filter((_, i) => i !== index));
  const move = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };
  const firstExtra = value.findIndex((fee) => fee.type === 'extra');

  return (
    <div className="space-y-3">
      <div>
        <Label>Event fees *</Label>
        <p className="text-xs text-muted-foreground">
          Logged-in members pay the Member fee for themselves. Anyone else pays the Guest fee for
          themselves. Every other person they bring is counted on one of these rows.
        </p>
      </div>
      {value.map((fee, index) => {
        const isExtra = fee.type === 'extra';
        return (
          <div key={fee.id ?? `${fee.type}-${index}`} className="flex items-center gap-2">
            {isExtra ? (
              <Input
                aria-label="Fee row name"
                value={fee.name}
                maxLength={100}
                placeholder="e.g. Ex-student, Child (under 3)"
                onChange={(e) => update(index, { name: e.target.value })}
                className="flex-1"
              />
            ) : (
              <span className="flex-1 text-sm font-medium px-3">{fee.name}</span>
            )}
            <span className="text-sm text-muted-foreground">৳</span>
            <Input
              aria-label={`${fee.name || 'Fee'} amount`}
              type="number"
              min={0}
              step={0.01}
              value={fee.amount}
              onChange={(e) => update(index, { amount: e.target.value })}
              className="w-32"
              required
            />
            {isExtra ? (
              <div className="flex gap-1">
                <Button type="button" variant="ghost" size="icon" aria-label="Move up"
                  disabled={index === firstExtra} onClick={() => move(index, -1)}>
                  <ArrowUp className="w-4 h-4" />
                </Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Move down"
                  disabled={index === value.length - 1} onClick={() => move(index, 1)}>
                  <ArrowDown className="w-4 h-4" />
                </Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Remove fee row"
                  onClick={() => remove(index)}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <div className="w-[7.5rem]" />
            )}
          </div>
        );
      })}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange([...value, { type: 'extra', name: '', amount: '' }])}
      >
        <Plus className="w-4 h-4 mr-1" />
        Add fee row
      </Button>
    </div>
  );
}
