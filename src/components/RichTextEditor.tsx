import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { EditorContent, useEditor, useEditorState, type Editor, type Extensions } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import { NodeSelection } from '@tiptap/pm/state';
import {
  Bold,
  Italic,
  Underline,
  Heading2,
  Heading3,
  Heading4,
  List,
  ListOrdered,
  Quote,
  Link as LinkIcon,
  Undo2,
  Redo2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  IndentIncrease,
  IndentDecrease,
  WrapText,
  ImagePlus,
  Loader2,
  Table as TableIcon,
  ChevronDown,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { getValidationErrors, handleApiError } from '@/lib/errorHandler';
import type { UploadedImage } from '@/types/api';
import { DataTextAlign } from '@/components/editor/DataTextAlign';
import { ParagraphLayout } from '@/components/editor/ParagraphLayout';
import { ConstitutionFigure, type FigureSize } from '@/components/editor/ConstitutionFigure';
import { FigurePanel } from '@/components/editor/FigurePanel';

interface RichTextEditorProps {
  /** Initial HTML. The editor owns its content after mounting; remount (via `key`) to reset it. */
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  id?: string;
  /** Table menu (header row, add/delete rows and columns). Read once on mount. */
  enableTables?: boolean;
  /** Alignment, indent, hanging indent and H4; also keeps photos in loaded content. Read once on mount. */
  enableLayout?: boolean;
  /** Uploads a photo and returns where it is stored; shows the photo button when set. */
  onUploadImage?: (file: File) => Promise<UploadedImage>;
}

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
const PHOTO_ERROR = 'Photos must be JPG, PNG or WebP and at most 5 MB.';

function ToolbarButton({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center rounded text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:pointer-events-none',
        active && 'bg-blue-100 text-blue-700 hover:bg-blue-100'
      )}
    >
      {children}
    </button>
  );
}

function Separator() {
  return <span className="mx-1 h-5 w-px bg-gray-200" />;
}

interface TableMenuState {
  inTable: boolean;
  canInsert: boolean;
  canAddRow: boolean;
  canDeleteRow: boolean;
  canAddColumn: boolean;
  canDeleteColumn: boolean;
  canDeleteTable: boolean;
}

function TableMenu({ editor, state }: { editor: Editor; state: TableMenuState }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  const items: { label: string; enabled: boolean; run: () => void }[] = [
    {
      label: 'Insert table (3 × 3, header row)',
      enabled: state.canInsert,
      run: () => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
    },
    { label: 'Add row below', enabled: state.canAddRow, run: () => editor.chain().focus().addRowAfter().run() },
    { label: 'Delete row', enabled: state.canDeleteRow, run: () => editor.chain().focus().deleteRow().run() },
    { label: 'Add column to the right', enabled: state.canAddColumn, run: () => editor.chain().focus().addColumnAfter().run() },
    { label: 'Delete column', enabled: state.canDeleteColumn, run: () => editor.chain().focus().deleteColumn().run() },
    { label: 'Delete table', enabled: state.canDeleteTable, run: () => editor.chain().focus().deleteTable().run() },
  ];

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        title="Table"
        aria-label="Table"
        aria-haspopup="menu"
        aria-expanded={open}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'inline-flex h-8 items-center gap-0.5 rounded px-1.5 text-gray-700 hover:bg-gray-100',
          (open || state.inTable) && 'bg-blue-100 text-blue-700 hover:bg-blue-100'
        )}
      >
        <TableIcon className="h-4 w-4" />
        <ChevronDown className="h-3 w-3" />
      </button>
      {open && (
        <div role="menu" className="absolute left-0 top-full z-20 mt-1 w-60 rounded-md border bg-white py-1 shadow-md">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              disabled={!item.enabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                item.run();
                setOpen(false);
              }}
              className="block w-full px-3 py-1.5 text-left text-sm text-gray-700 hover:bg-gray-100 disabled:pointer-events-none disabled:opacity-40"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Caption, alt text and size of the selected photo, or null when no photo is selected. */
function selectedFigure(editor: Editor | null): { caption: string; alt: string; size: FigureSize } | null {
  const selection = editor?.state.selection;
  if (!(selection instanceof NodeSelection) || selection.node.type.name !== 'constitutionFigure') {
    return null;
  }
  const { caption, alt, size } = selection.node.attrs;
  return { caption: caption ?? '', alt: alt ?? '', size: size === 'half' ? 'half' : 'full' };
}

/**
 * Formatting editor. Only produces what the backend sanitizers keep: paragraphs, bold, italic,
 * underline, H2/H3, lists, blockquotes and http/https/mailto links (leadership messages). The
 * optional props add what constitution pages also keep: H4, `data-align`, `data-indent`,
 * `data-hanging`, tables and `<figure data-size>` photos.
 */
export function RichTextEditor({
  value,
  onChange,
  placeholder,
  id,
  enableTables = false,
  enableLayout = false,
  onUploadImage,
}: RichTextEditorProps) {
  const enableFigures = enableLayout || Boolean(onUploadImage);
  const extended = enableTables || enableFigures;
  const [uploading, setUploading] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const extensions: Extensions = [
    StarterKit.configure({
      heading: { levels: enableLayout ? [2, 3, 4] : [2, 3] },
      code: false,
      codeBlock: false,
      horizontalRule: false,
      strike: false,
      link: {
        openOnClick: false,
        autolink: true,
        protocols: ['http', 'https', 'mailto'],
        isAllowedUri: (url) => /^(https?:|mailto:)/i.test(url),
      },
    }),
  ];
  if (enableLayout) {
    extensions.push(DataTextAlign, ParagraphLayout);
  }
  if (enableTables) {
    extensions.push(Table.configure({ resizable: false }), TableRow, TableHeader, TableCell);
  }
  if (enableFigures) {
    extensions.push(ConstitutionFigure);
  }

  const editor = useEditor({
    extensions,
    content: value,
    onUpdate: ({ editor: current }) => onChange(current.getHTML()),
    editorProps: {
      attributes: {
        ...(id ? { id } : {}),
        class:
          'min-h-[220px] px-4 py-3 text-sm leading-relaxed focus:outline-none ' +
          '[&_p]:my-2 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:mt-4 [&_h2]:mb-2 ' +
          '[&_h3]:text-lg [&_h3]:font-semibold [&_h3]:mt-3 [&_h3]:mb-2 ' +
          '[&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-1 ' +
          '[&_blockquote]:border-l-4 [&_blockquote]:border-gray-300 [&_blockquote]:pl-4 [&_blockquote]:text-gray-600 ' +
          '[&_a]:text-blue-700 [&_a]:underline' +
          (extended ? ' rte-extended' : ''),
        ...(placeholder ? { 'aria-placeholder': placeholder } : {}),
      },
    },
  });

  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current?.isActive('bold') ?? false,
      italic: current?.isActive('italic') ?? false,
      underline: current?.isActive('underline') ?? false,
      h2: current?.isActive('heading', { level: 2 }) ?? false,
      h3: current?.isActive('heading', { level: 3 }) ?? false,
      h4: (enableLayout && current?.isActive('heading', { level: 4 })) ?? false,
      alignLeft: (enableLayout && current?.isActive({ textAlign: 'left' })) ?? false,
      alignCenter: (enableLayout && current?.isActive({ textAlign: 'center' })) ?? false,
      alignRight: (enableLayout && current?.isActive({ textAlign: 'right' })) ?? false,
      canIndentMore: (enableLayout && current?.can().indentMore()) ?? false,
      canIndentLess: (enableLayout && current?.can().indentLess()) ?? false,
      hanging: (enableLayout && current?.isActive('paragraph', { hanging: true })) ?? false,
      table: {
        inTable: (enableTables && current?.isActive('table')) ?? false,
        canInsert: (enableTables && current?.can().insertTable({ rows: 3, cols: 3, withHeaderRow: true })) ?? false,
        canAddRow: (enableTables && current?.can().addRowAfter()) ?? false,
        canDeleteRow: (enableTables && current?.can().deleteRow()) ?? false,
        canAddColumn: (enableTables && current?.can().addColumnAfter()) ?? false,
        canDeleteColumn: (enableTables && current?.can().deleteColumn()) ?? false,
        canDeleteTable: (enableTables && current?.can().deleteTable()) ?? false,
      },
      figure: enableFigures ? selectedFigure(current) : null,
      bulletList: current?.isActive('bulletList') ?? false,
      orderedList: current?.isActive('orderedList') ?? false,
      blockquote: current?.isActive('blockquote') ?? false,
      link: current?.isActive('link') ?? false,
      canUndo: current?.can().undo() ?? false,
      canRedo: current?.can().redo() ?? false,
      isEmpty: current?.isEmpty ?? true,
    }),
  });

  if (!editor) return null;

  const setLink = () => {
    const previous = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('Link address (https://… or mailto:…). Leave empty to remove the link.', previous ?? 'https://');
    if (url === null) return;
    const trimmed = url.trim();
    if (trimmed === '' || trimmed === 'https://') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    if (!/^(https?:\/\/|mailto:)/i.test(trimmed)) {
      window.alert('Links must start with http://, https:// or mailto:');
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: trimmed }).run();
  };

  const choosePhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !onUploadImage) return;
    if (!PHOTO_TYPES.includes(file.type) || file.size > PHOTO_MAX_BYTES) {
      toast.error(PHOTO_ERROR);
      return;
    }
    setUploading(true);
    try {
      const image = await onUploadImage(file);
      if (editor.isDestroyed) return;
      editor
        .chain()
        .focus()
        .insertConstitutionFigure({
          src: image.url,
          alt: '',
          width: image.width,
          height: image.height,
          size: 'full',
          caption: '',
        })
        .run();
    } catch (error) {
      toast.error(getValidationErrors(error).image?.[0] ?? handleApiError(error));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="rounded-md border border-input bg-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
      <div className="flex flex-wrap items-center gap-1 border-b px-2 py-1" role="toolbar" aria-label="Formatting">
        <ToolbarButton label="Bold" active={state?.bold} onClick={() => editor.chain().focus().toggleBold().run()}>
          <Bold className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton label="Italic" active={state?.italic} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <Italic className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton label="Underline" active={state?.underline} onClick={() => editor.chain().focus().toggleUnderline().run()}>
          <Underline className="h-4 w-4" />
        </ToolbarButton>
        <span className="mx-1 h-5 w-px bg-gray-200" />
        <ToolbarButton label="Heading" active={state?.h2} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
          <Heading2 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton label="Subheading" active={state?.h3} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
          <Heading3 className="h-4 w-4" />
        </ToolbarButton>
        {enableLayout && (
          <ToolbarButton label="Small heading" active={state?.h4} onClick={() => editor.chain().focus().toggleHeading({ level: 4 }).run()}>
            <Heading4 className="h-4 w-4" />
          </ToolbarButton>
        )}
        <span className="mx-1 h-5 w-px bg-gray-200" />
        <ToolbarButton label="Bulleted list" active={state?.bulletList} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          <List className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton label="Numbered list" active={state?.orderedList} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          <ListOrdered className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton label="Quote" active={state?.blockquote} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
          <Quote className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton label="Link" active={state?.link} onClick={setLink}>
          <LinkIcon className="h-4 w-4" />
        </ToolbarButton>
        {enableLayout && (
          <>
            <Separator />
            <ToolbarButton label="Align left" active={state?.alignLeft} onClick={() => editor.chain().focus().toggleTextAlign('left').run()}>
              <AlignLeft className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton label="Align centre" active={state?.alignCenter} onClick={() => editor.chain().focus().toggleTextAlign('center').run()}>
              <AlignCenter className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton label="Align right" active={state?.alignRight} onClick={() => editor.chain().focus().toggleTextAlign('right').run()}>
              <AlignRight className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton label="Decrease indent" disabled={!state?.canIndentLess} onClick={() => editor.chain().focus().indentLess().run()}>
              <IndentDecrease className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton label="Increase indent" disabled={!state?.canIndentMore} onClick={() => editor.chain().focus().indentMore().run()}>
              <IndentIncrease className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              label="Hanging indent (numbered clause)"
              active={state?.hanging}
              onClick={() => editor.chain().focus().toggleHanging().run()}
            >
              <WrapText className="h-4 w-4" />
            </ToolbarButton>
          </>
        )}
        {(enableTables || onUploadImage) && <Separator />}
        {enableTables && state && <TableMenu editor={editor} state={state.table} />}
        {onUploadImage && (
          <>
            <ToolbarButton
              label={uploading ? 'Uploading photo…' : 'Insert photo'}
              disabled={uploading}
              onClick={() => photoInputRef.current?.click()}
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
            </ToolbarButton>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              tabIndex={-1}
              onChange={choosePhoto}
            />
          </>
        )}
        <span className="mx-1 h-5 w-px bg-gray-200" />
        <ToolbarButton label="Undo" disabled={!state?.canUndo} onClick={() => editor.chain().focus().undo().run()}>
          <Undo2 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton label="Redo" disabled={!state?.canRedo} onClick={() => editor.chain().focus().redo().run()}>
          <Redo2 className="h-4 w-4" />
        </ToolbarButton>
      </div>
      {state?.figure && (
        <FigurePanel editor={editor} caption={state.figure.caption} alt={state.figure.alt} size={state.figure.size} />
      )}
      <div className="relative">
        {state?.isEmpty && placeholder && (
          <p className="pointer-events-none absolute left-4 top-5 text-sm text-gray-400">{placeholder}</p>
        )}
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
