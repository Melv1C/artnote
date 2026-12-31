import { Document } from '@tiptap/extension-document';
import { Highlight } from '@tiptap/extension-highlight';
import { Superscript } from '@tiptap/extension-superscript';
import { TextAlign } from '@tiptap/extension-text-align';
import type { AnyExtension } from '@tiptap/react';
import { StarterKit } from '@tiptap/starter-kit';
import { Footnote, FootnoteReference, Footnotes } from 'tiptap-footnotes';

/** The look of a link in a text. */
export const richTextLinkClass =
  'text-primary hover:text-primary/80 underline underline-offset-2 decoration-primary/50';

/** The formatting every text keeps, then a field's own `extensions`. */
export function editorExtensions(extensions: readonly AnyExtension[]) {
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
    Footnote,
    FootnoteReference,
    ...extensions,
  ];
}
