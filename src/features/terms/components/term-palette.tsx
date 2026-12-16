import { type Editor, useEditorState } from '@tiptap/react';
import { BookOpenText, Check, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { useTerms } from '@/features/terms/hooks/use-terms';
import { sameTermLabel } from '@/features/terms/lib/term-label';
import { useDebounce } from '@/hooks/use-debounce';
import { MAX_PAGE_SIZE } from '@/lib/db/pagination';

import { TermForm } from './term-form';
import { TermMark } from './term-mark';

/**
 * The notice editor's "Terme" button: it links the selected words to a glossary term, or relinks
 * or unlinks the marked term under the cursor, through a palette.
 */
export function TermButton({ editor }: { editor: Editor }) {
  const [search, setSearch] = useState<string | null>(null);

  const { active, onDetail, empty } = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      active: current.isActive(TermMark.name),
      onDetail:
        current.isActive('paintingDetail') ||
        current.state.doc.rangeHasMark(
          current.state.selection.from,
          current.state.selection.to,
          current.schema.marks.paintingDetail,
        ),
      empty: current.state.selection.empty,
    }),
  });

  const openPalette = () => {
    const { from, to } = editor.state.selection;

    setSearch(editor.state.doc.textBetween(from, to, ' ').trim());
  };

  const close = () => setSearch(null);

  const link = (termId: string) => {
    close();

    editor.chain().focus().extendMarkRange(TermMark.name).setMark(TermMark.name, { termId }).run();
  };

  const unlink = () => {
    close();

    editor.chain().focus().extendMarkRange(TermMark.name).unsetMark(TermMark.name).run();
  };

  const currentTermId: unknown = active ? editor.getAttributes(TermMark.name).termId : undefined;

  return (
    <>
      <Button
        type="button"
        variant={active ? 'secondary' : 'ghost'}
        size="sm"
        className="h-8 px-3"
        disabled={onDetail || (empty && !active)}
        onClick={openPalette}
        title="Expliquer un terme du glossaire"
      >
        <BookOpenText />
        <span className="text-xs">Terme</span>
      </Button>
      <CommandDialog
        open={search !== null}
        onOpenChange={open => {
          if (!open) {
            close();
          }
        }}
        title="Expliquer un terme"
        description="Liez les mots sélectionnés à un terme du glossaire."
      >
        <TermPalette
          initialSearch={search ?? ''}
          currentTermId={typeof currentTermId === 'string' ? currentTermId : undefined}
          onLink={link}
          onUnlink={unlink}
        />
      </CommandDialog>
    </>
  );
}

function TermPalette({
  initialSearch,
  currentTermId,
  onLink,
  onUnlink,
}: {
  initialSearch: string;
  currentTermId?: string;
  onLink: (termId: string) => void;
  onUnlink: () => void;
}) {
  const [search, setSearch] = useState(initialSearch);
  const [creating, setCreating] = useState(false);
  const query = useDebounce(search.trim());

  const { data, isPlaceholderData } = useTerms({
    search: query || undefined,
    limit: MAX_PAGE_SIZE,
  });

  const terms = data?.terms ?? [];
  const label = search.trim();

  const canCreate =
    label !== '' &&
    query === label &&
    data !== undefined &&
    !isPlaceholderData &&
    !terms.some(term => sameTermLabel(term.label, label));

  if (creating) {
    return (
      // WARNING: the palette sits inside the notice form: its submit must not save the notice
      <div className="p-4" onSubmit={event => event.stopPropagation()}>
        <TermForm
          defaultLabel={label}
          onDone={termId => (termId ? onLink(termId) : setCreating(false))}
        />
      </div>
    );
  }

  return (
    <Command shouldFilter={false}>
      <CommandInput placeholder="Chercher un terme…" value={search} onValueChange={setSearch} />
      <CommandList>
        <CommandEmpty>Aucun terme.</CommandEmpty>
        {currentTermId && (
          <CommandGroup>
            <CommandItem onSelect={onUnlink}>
              <Trash2 /> Retirer le terme
            </CommandItem>
          </CommandGroup>
        )}
        <CommandGroup heading="Glossaire">
          {terms.map(term => (
            <CommandItem
              key={term.id}
              value={term.id}
              onSelect={() => onLink(term.id)}
              className="flex-col items-start gap-0.5"
            >
              <span className="flex items-center gap-2 font-medium">
                {term.label}
                {term.id === currentTermId && <Check className="size-3" />}
              </span>
              <span className="line-clamp-1 text-xs text-muted-foreground">{term.definition}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        {canCreate && (
          <CommandGroup>
            <CommandItem value="create" onSelect={() => setCreating(true)}>
              <Plus /> Créer le terme « {label} »
            </CommandItem>
          </CommandGroup>
        )}
      </CommandList>
    </Command>
  );
}
