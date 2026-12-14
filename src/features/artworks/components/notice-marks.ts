// The marks a notice's text carries besides formatting: glossary terms and painting details.

import { TERM_ID_ATTRIBUTE } from '@/features/terms/lib/term-ids';
import { cn } from '@/lib/utils';
import { Mark, mergeAttributes } from '@tiptap/react';
import { parseDetailRegion } from '../lib/painting-detail';

const termMarkClass =
  'underline decoration-dotted decoration-primary decoration-2 underline-offset-4';

/** Words of a notice linked to a glossary term. */
export const TermMark = Mark.create({
  name: 'term',
  // Typing after a term does not extend it
  inclusive: false,
  addAttributes: () => ({
    termId: {
      default: null,
      parseHTML: element => element.getAttribute(TERM_ID_ATTRIBUTE),
      renderHTML: attributes => ({ [TERM_ID_ATTRIBUTE]: attributes.termId as string }),
    },
  }),
  parseHTML: () => [{ tag: `span[${TERM_ID_ATTRIBUTE}]` }],
  renderHTML: ({ HTMLAttributes }) => [
    'span',
    mergeAttributes(HTMLAttributes, { class: termMarkClass }),
    0,
  ],
});

// A magnifier after the words (rich-text-editor.css) tells it from a term
const detailMarkClass =
  'painting-detail underline decoration-dashed decoration-primary decoration-1 underline-offset-4';

/**
 * Words of a notice linked to a detail, a rectangle of one of its images:
 * `<span data-detail-image="<imageId>" data-detail-region="x,y,w,h">`, in fractions of the image.
 */
export const PaintingDetailMark = Mark.create({
  name: 'paintingDetail',
  inclusive: false,
  // Words are a detail or a term, never both
  excludes: 'paintingDetail term',
  addAttributes: () => ({
    imageId: {
      default: null,
      parseHTML: element => element.getAttribute('data-detail-image'),
      renderHTML: attributes => ({ 'data-detail-image': attributes.imageId as string }),
    },
    region: {
      default: null,
      parseHTML: element => element.getAttribute('data-detail-region'),
      renderHTML: attributes => ({ 'data-detail-region': attributes.region as string }),
    },
  }),
  parseHTML: () => [{ tag: 'span[data-detail-image]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'span',
    mergeAttributes(HTMLAttributes, { class: detailMarkClass }),
    0,
  ],
});

/** A mark the reader opens: a button, or plain text when what it opens is gone. */
const openable = (opens: boolean, HTMLAttributes: Record<string, unknown>, markClass: string) =>
  opens
    ? ([
        'span',
        mergeAttributes(HTMLAttributes, {
          role: 'button',
          tabindex: '0',
          'aria-haspopup': 'dialog',
          class: cn(
            markClass,
            'cursor-pointer rounded-xs focus-visible:outline-2 focus-visible:outline-ring',
          ),
        }),
        0,
      ] as const)
    : (['span', 0] as const);

/**
 * The marks of a notice for its reader: a term of `termIds` opens its definition and a detail on
 * one of `imageIds` opens its image; a deleted term or a removed image reads as plain text.
 */
export function readerNoticeMarks(termIds: ReadonlySet<string>, imageIds: ReadonlySet<string>) {
  return [
    TermMark.extend({
      renderHTML: ({ mark, HTMLAttributes }) =>
        openable(termIds.has(mark.attrs.termId as string), HTMLAttributes, termMarkClass),
    }),
    PaintingDetailMark.extend({
      renderHTML: ({ mark, HTMLAttributes }) =>
        openable(
          imageIds.has(mark.attrs.imageId as string) &&
            parseDetailRegion(mark.attrs.region as string) !== null,
          HTMLAttributes,
          detailMarkClass,
        ),
    }),
  ];
}
