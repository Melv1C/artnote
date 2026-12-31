import { type AnyExtension, type Editor, EditorContent, useEditor } from '@tiptap/react';
import type { ReactElement } from 'react';

import { cn } from '@/lib/utils';

import { editorExtensions } from './extensions';
import { ALL_FEATURES, headingsClass, type RichTextFeature } from './formatting';
import { LoadingLines } from './loading-lines';
import { Toolbar } from './toolbar';
import { useEditorValue } from './use-editor-value';

import './footnotes.css';

interface RichTextEditorProps {
  value: string | null;
  onChange: (value: string | null) => void;
  /** The field's accessible name, such as its form label */
  label: string;
  className?: string;
  placeholder?: string;
  features?: readonly RichTextFeature[];
  /** The field's own marks and plugins, after the formatting every field keeps */
  extensions?: readonly AnyExtension[];
  /** The field's own toolbar groups, each with a `key`, after the formatting buttons */
  tools?: (editor: Editor) => ReactElement[];
}

const NO_EXTENSIONS: readonly AnyExtension[] = [];

/** A rich text field: a toolbar of `features` above the text. */
export function RichTextEditor({
  value,
  onChange,
  label,
  className,
  placeholder = 'Commencez à écrire…',
  features = ALL_FEATURES,
  extensions = NO_EXTENSIONS,
  tools,
}: RichTextEditorProps) {
  const editor = useEditor({
    extensions: editorExtensions(extensions),
    content: value || '',
    immediatelyRender: false,
    onUpdate: ({ editor: updated }) => onChange(updated.isEmpty ? null : updated.getHTML()),
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-label': label,
        'aria-multiline': 'true',
        class: 'min-h-[150px] focus:outline-none',
      },
    },
  });

  useEditorValue(editor, value);

  if (!editor) {
    return (
      <div className={cn('min-h-50 animate-pulse rounded-lg border', className)}>
        <div className="border-b p-3">
          <div className="h-8 w-full rounded-line bg-muted" />
        </div>
        <div className="space-y-3 p-4">
          <LoadingLines />
        </div>
      </div>
    );
  }

  return (
    <div className={cn('overflow-hidden rounded-lg border', className)}>
      <Toolbar editor={editor} features={features} tools={tools} />
      <div className="relative p-4">
        <EditorContent editor={editor} className={headingsClass} />
        {editor.isEmpty && (
          <div className="pointer-events-none absolute top-4 left-4 text-muted-foreground select-none">
            {placeholder}
          </div>
        )}
      </div>
    </div>
  );
}
