import { Extension } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import type { EditorState, Transaction } from '@tiptap/pm/state';

/** Deepest indent step; matches the backend sanitizer's allowed `data-indent` values (1–3). */
export const MAX_INDENT = 3;

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    paragraphLayout: {
      /** Indent the selected paragraphs one step (2em), up to 3 steps. */
      indentMore: () => ReturnType;
      /** Remove one indent step from the selected paragraphs. */
      indentLess: () => ReturnType;
      /** Turn the hanging indent (clause layout) on or off for the selected paragraphs. */
      toggleHanging: () => ReturnType;
    };
  }
}

type ParagraphChange = (paragraph: ProseMirrorNode) => Record<string, unknown> | null;

/** Applies `change` to every paragraph in the selection; true when at least one paragraph changes. */
function updateParagraphs(state: EditorState, tr: Transaction, dispatch: unknown, change: ParagraphChange): boolean {
  let changed = false;

  state.selection.ranges.forEach(({ $from, $to }) => {
    state.doc.nodesBetween($from.pos, $to.pos, (node, pos) => {
      if (node.type.name !== 'paragraph') {
        return true;
      }
      const next = change(node);
      if (next) {
        Object.entries(next).forEach(([key, value]) => {
          if (node.attrs[key] !== value) {
            changed = true;
            if (dispatch) {
              tr.setNodeAttribute(pos, key, value);
            }
          }
        });
      }
      return false;
    });
  });

  return changed;
}

function selectedParagraphs(state: EditorState): ProseMirrorNode[] {
  const paragraphs: ProseMirrorNode[] = [];
  state.selection.ranges.forEach(({ $from, $to }) => {
    state.doc.nodesBetween($from.pos, $to.pos, (node) => {
      if (node.type.name === 'paragraph') {
        paragraphs.push(node);
        return false;
      }
      return true;
    });
  });
  return paragraphs;
}

/**
 * Paragraph layout stored as `data-indent` (1–3) and `data-hanging="true"`, the only
 * paragraph attributes the backend sanitizer keeps besides `data-align`.
 */
export const ParagraphLayout = Extension.create({
  name: 'paragraphLayout',

  addGlobalAttributes() {
    return [
      {
        types: ['paragraph'],
        attributes: {
          indent: {
            default: null,
            parseHTML: (element) => {
              const value = Number(element.getAttribute('data-indent'));
              return Number.isInteger(value) && value >= 1 && value <= MAX_INDENT ? value : null;
            },
            renderHTML: (attributes) => (attributes.indent ? { 'data-indent': String(attributes.indent) } : {}),
          },
          hanging: {
            default: false,
            parseHTML: (element) => element.getAttribute('data-hanging') === 'true',
            renderHTML: (attributes) => (attributes.hanging ? { 'data-hanging': 'true' } : {}),
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      indentMore:
        () =>
        ({ state, tr, dispatch }) =>
          updateParagraphs(state, tr, dispatch, (paragraph) => ({
            indent: Math.min(MAX_INDENT, ((paragraph.attrs.indent as number | null) ?? 0) + 1),
          })),

      indentLess:
        () =>
        ({ state, tr, dispatch }) =>
          updateParagraphs(state, tr, dispatch, (paragraph) => {
            const indent = ((paragraph.attrs.indent as number | null) ?? 0) - 1;
            return { indent: indent >= 1 ? indent : null };
          }),

      toggleHanging:
        () =>
        ({ state, tr, dispatch }) => {
          const paragraphs = selectedParagraphs(state);
          const hanging = !(paragraphs.length > 0 && paragraphs.every((paragraph) => paragraph.attrs.hanging === true));
          return updateParagraphs(state, tr, dispatch, () => ({ hanging }));
        },
    };
  },
});
