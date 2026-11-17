import { Node } from '@tiptap/core';
import type { DOMOutputSpec } from '@tiptap/pm/model';
import { NodeSelection } from '@tiptap/pm/state';

export type FigureSize = 'full' | 'half';

export interface ConstitutionFigureAttributes {
  src: string;
  alt: string;
  width: number | null;
  height: number | null;
  size: FigureSize;
  caption: string;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    constitutionFigure: {
      /** Insert a photo (with optional caption) at the selection. */
      insertConstitutionFigure: (attributes: ConstitutionFigureAttributes) => ReturnType;
      /** Change attributes of the selected photo while keeping it selected. */
      updateConstitutionFigure: (attributes: Partial<ConstitutionFigureAttributes>) => ReturnType;
    };
  }
}

function imageOf(element: HTMLElement): HTMLImageElement | null {
  return element.querySelector('img');
}

function positiveInteger(value: string | null | undefined): number | null {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
}

/**
 * A photo block stored as `<figure data-size="full|half"><img src alt width height><figcaption>…</figcaption></figure>`,
 * the only figure markup the backend sanitizer keeps. Caption and alt text are edited in `FigurePanel`.
 */
export const ConstitutionFigure = Node.create({
  name: 'constitutionFigure',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      src: {
        default: '',
        parseHTML: (element) => imageOf(element)?.getAttribute('src') ?? '',
        rendered: false,
      },
      alt: {
        default: '',
        parseHTML: (element) => imageOf(element)?.getAttribute('alt') ?? '',
        rendered: false,
      },
      width: {
        default: null,
        parseHTML: (element) => positiveInteger(imageOf(element)?.getAttribute('width')),
        rendered: false,
      },
      height: {
        default: null,
        parseHTML: (element) => positiveInteger(imageOf(element)?.getAttribute('height')),
        rendered: false,
      },
      size: {
        default: 'full',
        parseHTML: (element) => (element.getAttribute('data-size') === 'half' ? 'half' : 'full'),
        rendered: false,
      },
      caption: {
        default: '',
        parseHTML: (element) => element.querySelector('figcaption')?.textContent?.trim() ?? '',
        rendered: false,
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'figure',
        getAttrs: (element) => (imageOf(element)?.getAttribute('src') ? null : false),
      },
    ];
  },

  renderHTML({ node }) {
    const { src, alt, width, height, size, caption } = node.attrs as ConstitutionFigureAttributes;
    const image: DOMOutputSpec = [
      'img',
      {
        src,
        alt: alt ?? '',
        ...(width ? { width: String(width) } : {}),
        ...(height ? { height: String(height) } : {}),
      },
    ];
    const figure = { 'data-size': size === 'half' ? 'half' : 'full' };

    return caption ? ['figure', figure, image, ['figcaption', {}, caption]] : ['figure', figure, image];
  },

  addCommands() {
    return {
      insertConstitutionFigure:
        (attributes) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: attributes }),

      updateConstitutionFigure:
        (attributes) =>
        ({ state, tr, dispatch }) => {
          const { selection } = state;
          if (!(selection instanceof NodeSelection) || selection.node.type.name !== this.name) {
            return false;
          }
          if (dispatch) {
            // Attribute steps keep the node (and the NodeSelection on it); updateAttributes would replace it.
            Object.entries(attributes).forEach(([key, value]) => tr.setNodeAttribute(selection.from, key, value));
          }
          return true;
        },
    };
  },
});
