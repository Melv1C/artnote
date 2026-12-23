import type { Editor } from '@tiptap/react';
import { useEffect } from 'react';

/**
 * Shows a value set from outside the editor, such as a form being reset, without reporting it back
 * as an edit: the editor's HTML can differ from a stored value that means the same. An empty editor
 * holds `<p></p>`, which an empty value already means.
 */
export function useEditorValue(editor: Editor | null, value: string | null) {
  useEffect(() => {
    if (!editor || (editor.isEmpty && !value) || value === editor.getHTML()) {
      return;
    }

    editor.commands.setContent(value ?? '', { emitUpdate: false });
  }, [editor, value]);
}
