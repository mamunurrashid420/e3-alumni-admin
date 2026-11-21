import { useId, type KeyboardEvent } from 'react';
import type { Editor } from '@tiptap/react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { FigureSize } from './ConstitutionFigure';

interface FigurePanelProps {
  editor: Editor;
  caption: string;
  alt: string;
  size: FigureSize;
}

/** Enter in these inputs must not submit the surrounding page form. */
function keepEnter(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key === 'Enter') {
    event.preventDefault();
  }
}

/** Settings for the selected photo, shown under the editor toolbar. */
export function FigurePanel({ editor, caption, alt, size }: FigurePanelProps) {
  const id = useId();
  const update = (attributes: { caption?: string; alt?: string; size?: FigureSize }) =>
    editor.commands.updateConstitutionFigure(attributes);

  return (
    <div className="flex flex-wrap items-end gap-3 border-b bg-muted/60 px-3 py-2" aria-label="Photo settings">
      <div className="min-w-[12rem] flex-1">
        <Label htmlFor={`${id}-caption`} className="text-xs">
          Caption
        </Label>
        <Input
          id={`${id}-caption`}
          className="mt-1 h-8"
          value={caption}
          placeholder="Shown under the photo (optional)"
          onKeyDown={keepEnter}
          onChange={(event) => update({ caption: event.target.value })}
        />
      </div>
      <div className="min-w-[12rem] flex-1">
        <Label htmlFor={`${id}-alt`} className="text-xs">
          Alt text
        </Label>
        <Input
          id={`${id}-alt`}
          className="mt-1 h-8"
          value={alt}
          placeholder="Describes the photo for screen readers"
          onKeyDown={keepEnter}
          onChange={(event) => update({ alt: event.target.value })}
        />
      </div>
      <div className="flex rounded-md border" role="group" aria-label="Photo width">
        {(['full', 'half'] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={size === option}
            onClick={() => update({ size: option })}
            className={cn(
              'h-8 px-3 text-sm first:rounded-l-md last:rounded-r-md',
              size === option ? 'bg-accent text-primary' : 'text-foreground/80 hover:bg-muted'
            )}
          >
            {option === 'full' ? 'Full width' : 'Half width'}
          </button>
        ))}
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-8 text-red-600 hover:text-red-700"
        onClick={() => editor.chain().focus().deleteSelection().run()}
      >
        <Trash2 />
        Remove
      </Button>
    </div>
  );
}
