import '@tanstack/react-start/server-only';
import { DOMParser, DOMSerializer } from '@tiptap/pm/model';
import { type AnyExtension, getSchema } from '@tiptap/react';
import { Window } from 'happy-dom';

import { editorExtensions } from '@/components/rich-text/extensions';
import { shortenAddressLinks } from '@/lib/text/rich-text-links';
import { z } from '@/lib/zod';

const RenderedTextSchema = z.string().brand<'RenderedText'>();

/** HTML that `renderRichText` filtered: the only HTML a page may insert as it is. */
export type RenderedText = z.infer<typeof RenderedTextSchema>;

// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- happy-dom implements the browser's DOM under its own types
const { document } = new Window() as unknown as typeof globalThis;

/**
 * A stored text as readers see it. It goes through the editor's own schema, with a field's `marks`:
 * whatever the editor could not have written is dropped. Null when there is nothing to read.
 */
export function renderRichText(html: string | null, marks: readonly AnyExtension[] = []) {
  if (!html?.trim() || html === '<p></p>') {
    return null;
  }

  const schema = getSchema(editorExtensions(marks));
  const stored = document.createElement('div');
  const text = document.createElement('div');

  stored.innerHTML = shortenAddressLinks(html);

  const { content } = DOMParser.fromSchema(schema).parse(stored);

  DOMSerializer.fromSchema(schema).serializeFragment(content, { document }, text);

  for (const block of text.querySelectorAll('p, h1, h2, h3')) {
    if (!block.lastChild || block.lastChild.nodeName === 'BR') {
      block.append(document.createElement('br'));
    }
  }

  return RenderedTextSchema.parse(text.innerHTML);
}
