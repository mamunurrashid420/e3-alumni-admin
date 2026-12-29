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
 * Member and Guest rows (amount only, never removed) followed by the admin's participant types
 * (name, amount and whether a batch is asked; removable and reorderable). The public form's
 * dropdown shows them in this order.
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
        <Label>Participant types and fees *</Label>
        <p className="text-xs text-muted-foreground">
          Logged-in members pay the Member fee. Everyone else chooses one of the types you add here
          and pays its fee. The Guest fee is charged for each person someone brings along. Tick
          Batch if that type must give an SSC/JSC batch (gatherings only).
        </p>
        {firstExtra === -1 && (
          <p className="mt-1 text-xs font-medium text-destructive">
            With no participant types, only members can register.
          </p>
        )}
      </div>
      {value.map((fee, index) => {
        const isExtra = fee.type === 'extra';
        return (
          <div key={fee.id ?? `${fee.type}-${index}`} className="flex items-center gap-2">
            {isExtra ? (
              <Input
                aria-label="Participant type name"
                value={fee.name}
                maxLength={100}
                placeholder="e.g. Ex-student, Teacher"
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
              <div className="flex w-[12rem] items-center gap-1">
                <label className="mr-1 flex items-center gap-1.5 text-sm">
                  <input
                    type="checkbox"
                    aria-label={`${fee.name || 'Participant type'} needs a batch`}
                    checked={fee.needs_batch}
                    onChange={(e) => update(index, { needs_batch: e.target.checked })}
                  />
                  Batch
                </label>
                <Button type="button" variant="ghost" size="icon" aria-label="Move up"
                  disabled={index === firstExtra} onClick={() => move(index, -1)}>
                  <ArrowUp className="w-4 h-4" />
                </Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Move down"
                  disabled={index === value.length - 1} onClick={() => move(index, 1)}>
                  <ArrowDown className="w-4 h-4" />
                </Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Remove participant type"
                  onClick={() => remove(index)}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <div className="w-[12rem]" />
            )}
          </div>
        );
      })}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange([...value, { type: 'extra', name: '', amount: '', needs_batch: false }])}
      >
        <Plus className="w-4 h-4 mr-1" />
        Add participant type
      </Button>
    </div>
  );
}
