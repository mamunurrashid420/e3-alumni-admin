import { TextAlign } from '@tiptap/extension-text-align';

const ALIGNMENTS = ['left', 'center', 'right'];

/**
 * Text alignment stored as `data-align` (the backend sanitizer drops `style`).
 * Commands are TipTap's own: `setTextAlign`, `unsetTextAlign`, `toggleTextAlign`.
 */
export const DataTextAlign = TextAlign.extend({
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          textAlign: {
            default: null,
            parseHTML: (element) => {
              const value = element.getAttribute('data-align');
              return value && this.options.alignments.includes(value) ? value : null;
            },
            renderHTML: (attributes) =>
              this.options.alignments.includes(attributes.textAlign) ? { 'data-align': attributes.textAlign } : {},
          },
        },
      },
    ];
  },

  addKeyboardShortcuts() {
    return {
      'Mod-Shift-l': () => this.editor.commands.setTextAlign('left'),
      'Mod-Shift-e': () => this.editor.commands.setTextAlign('center'),
      'Mod-Shift-r': () => this.editor.commands.setTextAlign('right'),
    };
  },
}).configure({
  types: ['paragraph', 'heading'],
  alignments: ALIGNMENTS,
  defaultAlignment: null,
});
