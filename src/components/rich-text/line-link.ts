import type { Editor } from '@tiptap/react';

import { linkHref } from '@/lib/text/rich-text-links';

/** The address of the link the selection is on, or null outside a link. */
export function currentHref(editor: Editor) {
  const { href }: Record<string, unknown> = editor.getAttributes('link');

  return typeof href === 'string' ? href : null;
}

/**
 * Links the selected words, or the link the selection is on, to the address typed as `draft`; an
 * address that leads nowhere removes the link. With nothing selected, the address is its own text.
 */
export function applyLink(editor: Editor, draft: string) {
  const href = linkHref(draft);
  const chain = editor.chain().focus();

  if (!href) {
    chain.extendMarkRange('link').unsetLink().run();
  } else if (editor.state.selection.empty && !editor.isActive('link')) {
    chain
      .insertContent({
        type: 'text',
        text: draft.trim(),
        marks: [{ type: 'link', attrs: { href } }],
      })
      // WARNING: without this, what the writer types next joins the link
      .unsetMark('link')
      .run();
  } else {
    chain.extendMarkRange('link').setLink({ href }).run();
  }
}
