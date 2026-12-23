import { Document } from '@tiptap/extension-document';
import { PluginKey } from '@tiptap/pm/state';
import { EditorContent, useEditor } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import { StarterKit } from '@tiptap/starter-kit';
import { useEffect, useRef } from 'react';

import { useConstant } from '@/hooks/use-constant';
import { cn } from '@/lib/utils';

import { richTextLinkClass } from './extensions';
import { LineBubbleButtons, LinkDraftField } from './line-bubble';
import { applyLink, currentHref } from './line-link';
import { useEditorValue } from './use-editor-value';
import { useLinkDraft } from './use-link-draft';

interface RichTextLineEditorProps {
  value: string | null;
  onChange: (value: string | null) => void;
  /** The field's accessible name, such as "Légende de l’image 1" */
  label: string;
  placeholder?: string;
  className?: string;
}

const lineExtensions = () => [
  StarterKit.configure({
    document: false,
    heading: false,
    blockquote: false,
    bulletList: false,
    orderedList: false,
    listItem: false,
    listKeymap: false,
    codeBlock: false,
    code: false,
    horizontalRule: false,
    hardBreak: false,
    strike: false,
    underline: false,
    trailingNode: false,
    link: {
      openOnClick: false,
      autolink: true,
      linkOnPaste: true,
      defaultProtocol: 'https',
      HTMLAttributes: { class: richTextLinkClass },
    },
  }),
  Document.extend({ content: 'paragraph' }),
];

// WARNING: the bubble registers its plugin again whenever this object changes
const BUBBLE_OPTIONS = { placement: 'top', offset: 8 } as const;

/**
 * A one-line rich text field, such as an image legend: it looks like an input, and selecting
 * words offers italic, bold and a link in a bubble above them (also Ctrl+I, Ctrl+B, Ctrl+K).
 * The text stays one paragraph: Enter does nothing and pasted line breaks become spaces.
 */
export function RichTextLineEditor({
  value,
  onChange,
  label,
  placeholder,
  className,
}: RichTextLineEditorProps) {
  const openLinkRef = useRef<(() => void) | null>(null);

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: lineExtensions(),
    content: value || '',
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-label': label,
        'aria-multiline': 'false',
        class: 'outline-none [&_p]:m-0',
      },
      handleKeyDown: (_view, event) => {
        if (event.key === 'Enter') {
          return true;
        }

        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
          event.preventDefault();

          openLinkRef.current?.();

          return true;
        }

        return false;
      },
      transformPastedText: text => text.replaceAll(/\s*[\r\n]+\s*/gu, ' '),
    },
    onUpdate: ({ editor: updated }) => onChange(updated.isEmpty ? null : updated.getHTML()),
  });

  useEditorValue(editor, value);

  const bubbleKey = useConstant(() => new PluginKey('richTextLineBubble'));
  const { draft, setDraft, showDraft, shouldShow, fieldRef } = useLinkDraft(editor, bubbleKey);

  useEffect(() => {
    openLinkRef.current = () => {
      if (editor) {
        showDraft(currentHref(editor) ?? '');
      }
    };
  }, [editor, showDraft]);

  if (!editor) {
    return (
      <div className={cn('h-9 w-full animate-pulse rounded-lg border bg-muted/40', className)} />
    );
  }

  return (
    <div className={cn('relative w-full min-w-0', className)}>
      <div className="relative rounded-lg border border-input bg-card px-3 py-1.5 text-sm/6 shadow-xs transition-shadow focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30">
        <EditorContent editor={editor} />
        {editor.isEmpty && placeholder && (
          <span className="pointer-events-none absolute top-1.5 left-3 text-muted-foreground select-none">
            {placeholder}
          </span>
        )}
      </div>

      <BubbleMenu
        editor={editor}
        pluginKey={bubbleKey}
        options={BUBBLE_OPTIONS}
        shouldShow={shouldShow}
        role="toolbar"
        aria-label={`Mise en forme : ${label}`}
        className="z-50 flex items-center gap-0.5 rounded-lg border bg-popover p-1 text-popover-foreground shadow-md"
      >
        {draft === null ? (
          <LineBubbleButtons editor={editor} onEditLink={showDraft} />
        ) : (
          <LinkDraftField
            ref={fieldRef}
            draft={draft}
            onChange={setDraft}
            onApply={() => {
              applyLink(editor, draft);

              showDraft(null);
            }}
            onCancel={() => {
              showDraft(null);

              editor.commands.focus();
            }}
          />
        )}
      </BubbleMenu>
    </div>
  );
}
