import { TermMark, termMarkClass } from '@/features/terms/components/term-mark';
import { cn } from '@/lib/utils';
import { Mark, mergeAttributes } from '@tiptap/react';
import { parseDetailRegion } from '../lib/painting-detail';
import './notice-marks.css';

const detailMarkClass =
  'painting-detail underline decoration-dashed decoration-primary decoration-1 underline-offset-4';

/**
 * Words of a notice linked to a detail, a rectangle of one of its images:
 * `<span data-detail-image="<imageId>" data-detail-region="x,y,w,h">`, in fractions of the image.
 */
export const PaintingDetailMark = Mark.create({
  name: 'paintingDetail',
  inclusive: false,
  excludes: `paintingDetail ${TermMark.name}`,
  addAttributes: () => ({
    imageId: {
      default: null,
      parseHTML: element => element.getAttribute('data-detail-image'),
      renderHTML: (attributes: Record<string, unknown>) => ({
        'data-detail-image': attributes.imageId,
      }),
    },
    region: {
      default: null,
      parseHTML: element => element.getAttribute('data-detail-region'),
      renderHTML: (attributes: Record<string, unknown>) => ({
        'data-detail-region': attributes.region,
      }),
    },
  }),
  parseHTML: () => [{ tag: 'span[data-detail-image]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'span',
    mergeAttributes(HTMLAttributes, { class: detailMarkClass }),
    0,
  ],
});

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
        openable(
          typeof mark.attrs.termId === 'string' && termIds.has(mark.attrs.termId),
          HTMLAttributes,
          termMarkClass,
        ),
    }),
    PaintingDetailMark.extend({
      renderHTML: ({ mark, HTMLAttributes }) =>
        openable(
          typeof mark.attrs.imageId === 'string' &&
            imageIds.has(mark.attrs.imageId) &&
            parseDetailRegion(mark.attrs.region) !== null,
          HTMLAttributes,
          detailMarkClass,
        ),
    }),
  ];
}
