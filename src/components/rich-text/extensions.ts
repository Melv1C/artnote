import { Document } from '@tiptap/extension-document';
import { Highlight } from '@tiptap/extension-highlight';
import { Superscript } from '@tiptap/extension-superscript';
import { TextAlign } from '@tiptap/extension-text-align';
import type { AnyExtension } from '@tiptap/react';
import { StarterKit } from '@tiptap/starter-kit';
import { Footnote, FootnoteReference, Footnotes } from 'tiptap-footnotes';

import './footnotes.css';

/** The levels of a text's headings: Tiptap gives them all one class, so their container styles them. */
export const headingsClass =
  '[&_:is(h1,h2,h3)]:font-bold [&_:is(h1,h2,h3)]:leading-tight [&_h1]:text-2xl [&_h1]:mt-6 [&_h1]:mb-4 [&_h2]:text-xl [&_h2]:mt-5 [&_h2]:mb-3 [&_h3]:text-lg [&_h3]:mt-4 [&_h3]:mb-2';

/** The look of a link in a text. */
export const richTextLinkClass =
  'text-primary hover:text-primary/80 underline underline-offset-2 decoration-primary/50';

/** The formatting every text keeps, with `footnotes` as its footnote nodes and a field's own `extensions`. */
export function editorExtensions(
  extensions: readonly AnyExtension[],
  footnotes: readonly AnyExtension[] = [Footnote, FootnoteReference],
) {
  return [
    StarterKit.configure({
      // WARNING: tiptap-footnotes needs a document that ends with the footnotes, added below
      document: false,
      heading: { levels: [1, 2, 3] },
      underline: { HTMLAttributes: { class: 'underline decoration-2' } },
      bulletList: { HTMLAttributes: { class: 'list-disc pl-6 space-y-1' } },
      orderedList: { HTMLAttributes: { class: 'list-decimal pl-6 space-y-1' } },
      listItem: { HTMLAttributes: { class: 'leading-relaxed' } },
      blockquote: {
        HTMLAttributes: {
          class: 'border-l-4 border-muted-foreground/20 pl-4 italic text-muted-foreground my-4',
        },
      },
      paragraph: { HTMLAttributes: { class: 'leading-relaxed' } },
      link: { HTMLAttributes: { class: richTextLinkClass } },
    }),
    Superscript.configure({ HTMLAttributes: { class: 'text-xs align-super' } }),
    Highlight.configure({
      HTMLAttributes: { class: 'bg-yellow-200 text-inherit dark:bg-yellow-900/50 rounded px-1' },
    }),
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    Document.extend({ content: 'block+ footnotes?' }),
    Footnotes,
    ...footnotes,
    ...extensions,
  ];
}

/**
 * Every text numbers its footnotes from 1, so a page can hold several `#fn:1`. `textId` makes the
 * anchors of one text its own: the browser then jumps to the right footnote, and Back returns.
 */
export const pageFootnotes = (textId: string) => [
  Footnote.extend({
    renderHTML: ({ HTMLAttributes }) => [
      'li',
      { ...HTMLAttributes, id: `${textId}${HTMLAttributes.id}` },
      0,
    ],
  }),
  FootnoteReference.extend({
    renderHTML: ({ node, HTMLAttributes }) => {
      const number: unknown = node.attrs.referenceNumber;
      const anchor = String(number);

      return [
        'sup',
        { id: `${textId}fnref:${anchor}` },
        [
          'a',
          {
            ...HTMLAttributes,
            class: 'footnote-ref',
            href: `#${textId}fn:${anchor}`,
            'data-reference-number': number,
          },
          number ?? '',
        ],
      ];
    },
  }),
];
