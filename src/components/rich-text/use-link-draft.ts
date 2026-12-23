import type { PluginKey } from '@tiptap/pm/state';
import type { Editor } from '@tiptap/react';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * The address being typed for a link in the bubble of `editor`, null while the bubble shows the
 * formatting buttons. A press outside both the address field (`fieldRef`) and the editor drops it.
 */
export function useLinkDraft(editor: Editor | null, bubbleKey: PluginKey) {
  const [draft, setDraft] = useState<string | null>(null);
  const isEditingRef = useRef(false);
  const fieldRef = useRef<HTMLDivElement>(null);
  const isOpen = draft !== null;

  // WARNING: the bubble checks whether to show only when the text or selection changes, so tell it directly
  const showDraft = useCallback(
    (next: string | null) => {
      isEditingRef.current = next !== null;

      setDraft(next);

      editor?.view.dispatch(editor.state.tr.setMeta(bubbleKey, next === null ? 'hide' : 'show'));
    },
    [editor, bubbleKey],
  );

  useEffect(() => {
    if (!isOpen || !editor) {
      return;
    }

    const onPointerDown = ({ target }: PointerEvent) => {
      if (
        target instanceof Node &&
        (fieldRef.current?.contains(target) === true || editor.view.dom.contains(target))
      ) {
        return;
      }

      showDraft(null);
    };

    document.addEventListener('pointerdown', onPointerDown);

    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [isOpen, editor, showDraft]);

  const shouldShow = useCallback(
    ({ editor: current, from, to }: { editor: Editor; from: number; to: number }) =>
      isEditingRef.current || (current.isFocused && (from !== to || current.isActive('link'))),
    [],
  );

  return { draft, setDraft, showDraft, shouldShow, fieldRef };
}
