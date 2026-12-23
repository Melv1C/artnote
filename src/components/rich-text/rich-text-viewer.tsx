import { type AnyExtension, EditorContent, useEditor } from '@tiptap/react';
import { useId } from 'react';

import { shortenAddressLinks } from '@/lib/text/rich-text-links';
import { cn } from '@/lib/utils';

import { editorExtensions, headingsClass, pageFootnotes } from './extensions';
import { LoadingLines } from './loading-lines';
import { useEditorValue } from './use-editor-value';

const VIEWER_VARIANTS = {
  default: '',
  reading: 'reading',
  'reading-sm': 'reading-sm',
  notes: 'reading reading-sm text-muted-foreground',
  caption: 'text-xs',
};

const NO_EXTENSIONS: readonly AnyExtension[] = [];

/**
 * Rich text to read. `extensions` add a field's own marks, such as marks that open something:
 * the viewer is rebuilt when their identity changes, so a caller memoizes them.
 */
export function RichTextViewer({
  content,
  extensions = NO_EXTENSIONS,
  variant = 'default',
  className: callerClassName,
}: {
  content: string | null;
  extensions?: readonly AnyExtension[];
  /** The text's typography: `reading` for a notice, `notes` for its bibliography */
  variant?: keyof typeof VIEWER_VARIANTS;
  className?: string;
}) {
  const id = useId();
  const className = cn(VIEWER_VARIANTS[variant], callerClassName);
  const html = content ? shortenAddressLinks(content) : '';

  const editor = useEditor(
    {
      extensions: editorExtensions(extensions, pageFootnotes(id)),
      content: html,
      immediatelyRender: false,
      editable: false,
    },
    [extensions, id],
  );

  useEditorValue(editor, html);

  if (!html.trim() || html === '<p></p>') {
    return null;
  }

  if (!editor) {
    return (
      <div className={cn('animate-pulse', className)}>
        <div className="space-y-3">
          <LoadingLines />
        </div>
      </div>
    );
  }

  return (
    <div className={cn('wrap-anywhere', className)}>
      <EditorContent editor={editor} className={headingsClass} />
    </div>
  );
}
