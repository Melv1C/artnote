import { mergeAttributes, Mark } from '@tiptap/react';

import { TERM_ID_ATTRIBUTE } from '@/features/terms/lib/term-ids';

export const termMarkClass =
  'underline decoration-dotted decoration-primary decoration-2 underline-offset-4';

/** Words of a notice linked to a glossary term. */
export const TermMark = Mark.create({
  name: 'term',
  inclusive: false,
  addAttributes: () => ({
    termId: {
      default: null,
      parseHTML: element => element.getAttribute(TERM_ID_ATTRIBUTE),
      renderHTML: (attributes: Record<string, unknown>) => ({
        [TERM_ID_ATTRIBUTE]: attributes.termId,
      }),
    },
  }),
  parseHTML: () => [{ tag: `span[${TERM_ID_ATTRIBUTE}]` }],
  renderHTML: ({ HTMLAttributes }) => [
    'span',
    mergeAttributes(HTMLAttributes, { class: termMarkClass }),
    0,
  ],
});
