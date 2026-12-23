import type { Editor } from '@tiptap/react';
import {
  Bold,
  Check,
  ExternalLink,
  Italic,
  Link as LinkIcon,
  Pencil,
  Unlink,
  X,
} from 'lucide-react';
import type { ReactNode, Ref } from 'react';

import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

import { currentHref } from './line-link';

/** The address being typed for a link. No form: it would submit the notice form around this field. */
export function LinkDraftField({
  ref,
  draft,
  onChange,
  onApply,
  onCancel,
}: {
  ref: Ref<HTMLDivElement>;
  draft: string;
  onChange: (draft: string) => void;
  onApply: () => void;
  onCancel: () => void;
}) {
  return (
    <div ref={ref} className="flex items-center gap-1">
      <Input
        // oxlint-disable-next-line jsx-a11y/no-autofocus -- the writer just asked to type an address
        autoFocus
        aria-label="Adresse du lien"
        value={draft}
        onChange={event => onChange(event.target.value)}
        onKeyDown={event => {
          if (event.key === 'Enter') {
            event.preventDefault();

            onApply();
          } else if (event.key === 'Escape') {
            event.preventDefault();

            onCancel();
          }
        }}
        placeholder="Coller une adresse…"
        variant="mini"
        className="w-60"
      />
      <BubbleButton label="Valider le lien" onClick={onApply}>
        <Check />
      </BubbleButton>
      <BubbleButton label="Annuler" onClick={onCancel}>
        <X />
      </BubbleButton>
    </div>
  );
}

/** The bubble's buttons: those of the link the cursor is in, or the formatting of selected words. */
export function LineBubbleButtons({
  editor,
  onEditLink,
}: {
  editor: Editor;
  onEditLink: (href: string) => void;
}) {
  const href = currentHref(editor);

  if (editor.state.selection.empty && href) {
    return (
      <>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="flex max-w-56 items-center gap-1 px-2 text-xs text-primary underline underline-offset-2"
        >
          <span className="truncate">{href}</span>
          <ExternalLink className="size-3 shrink-0" />
          <span className="sr-only">(nouvel onglet)</span>
        </a>
        <BubbleButton label="Modifier le lien" onClick={() => onEditLink(href)}>
          <Pencil />
        </BubbleButton>
        <BubbleButton
          label="Retirer le lien"
          onClick={() => {
            editor.chain().focus().extendMarkRange('link').unsetLink().run();
          }}
        >
          <Unlink />
        </BubbleButton>
      </>
    );
  }

  return (
    <>
      <BubbleButton
        label="Italique"
        shortcut="Ctrl+I"
        active={editor.isActive('italic')}
        onClick={() => {
          editor.chain().focus().toggleItalic().run();
        }}
      >
        <Italic />
      </BubbleButton>
      <BubbleButton
        label="Gras"
        shortcut="Ctrl+B"
        active={editor.isActive('bold')}
        onClick={() => {
          editor.chain().focus().toggleBold().run();
        }}
      >
        <Bold />
      </BubbleButton>
      <span className="mx-0.5 h-5 w-px bg-border" />
      <BubbleButton
        label="Lien"
        shortcut="Ctrl+K"
        active={editor.isActive('link')}
        onClick={() => onEditLink(href ?? '')}
      >
        <LinkIcon />
      </BubbleButton>
    </>
  );
}

function BubbleButton({
  label,
  shortcut,
  active,
  onClick,
  children,
}: {
  label: string;
  shortcut?: string;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={shortcut ? `${label} (${shortcut})` : label}
      aria-pressed={active}
      // WARNING: a press must not take the focus, or the editor loses its selection
      onMouseDown={event => event.preventDefault()}
      onClick={onClick}
      className={cn(
        'inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground [&_svg]:size-3.5',
        active === true && 'bg-accent text-foreground',
      )}
    >
      {children}
    </button>
  );
}
