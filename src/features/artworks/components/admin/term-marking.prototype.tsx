/**
 * PROTOTYPE (#236), throwaway: how does a writer mark an art term in the notice editor?
 * Three variants of the notice field, switchable with `?variant=A|B|C` on the notice editor
 * (/dashboard/artworks/create or …/$artworkId/edit) and the floating bar at the bottom.
 *   A. Toolbar button + term palette
 *   B. Bubble on the selection, with the definition shown on a marked term
 *   C. Automatic suggestions in a side panel
 * The glossary is in memory (lost on reload); nothing here reaches the server except the
 * notice HTML when the writer saves.
 */
import { PrototypeSwitcher, usePrototypeVariant } from '@/components/prototype-switcher';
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
import { Input } from '@/components/ui/input';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { PluginKey } from '@tiptap/pm/state';
import { type Editor, Mark, mergeAttributes } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import { BookOpenText, Check, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { type ReactNode, useCallback, useMemo, useRef, useState } from 'react';

interface Term {
  id: string;
  label: string;
  definition: string;
}

const INITIAL_TERMS: Term[] = [
  {
    id: 'glacis',
    label: 'glacis',
    definition:
      'Couche de peinture très diluée et transparente, posée sur une couche sèche pour en modifier la teinte.',
  },
  {
    id: 'sfumato',
    label: 'sfumato',
    definition:
      'Modelé vaporeux sans contours nets, obtenu par des glacis successifs ; associé à Léonard de Vinci.',
  },
  {
    id: 'clair-obscur',
    label: 'clair-obscur',
    definition: 'Contraste marqué entre zones éclairées et zones d’ombre pour modeler les volumes.',
  },
  {
    id: 'empatement',
    label: 'empâtement',
    definition: 'Couche de peinture épaisse qui garde la trace du pinceau ou du couteau.',
  },
  {
    id: 'repentir',
    label: 'repentir',
    definition:
      'Modification faite par le peintre en cours de travail, parfois visible sous la couche finale.',
  },
  {
    id: 'grisaille',
    label: 'grisaille',
    definition:
      'Peinture en camaïeu de gris qui imite la sculpture, fréquente au revers des volets.',
  },
  {
    id: 'polyptyque',
    label: 'polyptyque',
    definition: 'Œuvre peinte composée de plusieurs panneaux, souvent articulés.',
  },
  {
    id: 'retable',
    label: 'retable',
    definition: 'Décor peint ou sculpté placé derrière la table d’autel.',
  },
];

const SAMPLE_NOTICE = `<p>Le panneau central de ce polyptyque montre la Vierge dans un intérieur flamand. Le peintre superpose les glacis pour obtenir la profondeur des rouges, tandis qu’un sfumato discret adoucit les carnations.</p><p>L’examen en réflectographie révèle un repentir dans la position de la main droite. Fermé, le retable présente au revers des volets deux saints en grisaille.</p><p>Le clair-obscur du fond contraste avec les empâtements des bijoux, où chaque glacis capte la lumière.</p>`;

const TermMark = Mark.create({
  name: 'term',
  inclusive: false,
  addAttributes() {
    return {
      termId: {
        default: null,
        parseHTML: element => element.getAttribute('data-term-id'),
        renderHTML: attributes => ({ 'data-term-id': attributes.termId as string }),
      },
    };
  },
  parseHTML() {
    return [{ tag: 'span[data-term-id]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        class:
          'underline decoration-dotted decoration-primary decoration-2 underline-offset-4 cursor-help',
      }),
      0,
    ];
  },
});

const EXTENSIONS = [TermMark];

// Stable: the bubble registers its plugin again whenever its props change
const toBody = () => document.body;

// ——— Pure helpers ———

/** Lower case, no accents, one character per character so positions stay valid */
const fold = (text: string) =>
  text
    .split('')
    .map(char => char.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().slice(0, 1))
    .join('');

interface Occurrence {
  from: number;
  to: number;
  text: string;
  marked: boolean;
}

/** Every place a term's label appears in the notice, singular or plural */
function findOccurrences(editor: Editor, term: Term): Occurrence[] {
  const escaped = fold(term.label).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`(?<!\\p{L})${escaped}[sx]?(?!\\p{L})`, 'gu');
  const found: Occurrence[] = [];
  editor.state.doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;
    for (const match of fold(node.text).matchAll(pattern)) {
      const from = pos + match.index;
      found.push({
        from,
        to: from + match[0].length,
        text: node.text.slice(match.index, match.index + match[0].length),
        marked: node.marks.some(mark => mark.type.name === 'term'),
      });
    }
  });
  return found;
}

interface MarkedTerm {
  termId: string;
  text: string;
  from: number;
}

function markedTerms(editor: Editor): MarkedTerm[] {
  const found: MarkedTerm[] = [];
  editor.state.doc.descendants((node, pos) => {
    const mark = node.marks.find(({ type }) => type.name === 'term');
    if (!node.isText || !mark) return;
    const last = found.at(-1);
    const termId = mark.attrs.termId as string;
    // Adjacent text nodes (bold inside a term) belong to the same mark
    if (last && last.termId === termId && last.from + last.text.length === pos)
      last.text += node.text;
    else found.push({ termId, text: node.text ?? '', from: pos });
  });
  return found;
}

const selectedText = (editor: Editor) =>
  editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to, ' ').trim();

const currentTermId = (editor: Editor) => editor.getAttributes('term').termId as string | undefined;

const applyTerm = (editor: Editor, termId: string) =>
  editor.chain().focus().extendMarkRange('term').setMark('term', { termId }).run();

const removeTerm = (editor: Editor) =>
  editor.chain().focus().extendMarkRange('term').unsetMark('term').run();

const matches = (term: Term, query: string) => {
  const q = fold(query.trim());
  return !q || fold(term.label).includes(q) || q.startsWith(fold(term.label));
};

// ——— Glossary state shared by the variants ———

interface Glossary {
  terms: Term[];
  create: (label: string, definition: string) => Term;
}

function useGlossary(): Glossary {
  const [terms, setTerms] = useState(INITIAL_TERMS);
  const create = (label: string, definition: string) => {
    const term = { id: `${fold(label)}-${Date.now()}`, label: label.trim(), definition };
    setTerms(previous => [...previous, term]);
    return term;
  };
  return { terms, create };
}

const termById = (glossary: Glossary, id: string | undefined) =>
  glossary.terms.find(term => term.id === id);

/** A new term's definition, typed where the writer marks it */
function NewTermForm({
  label: initialLabel,
  onCreate,
  onCancel,
}: {
  label: string;
  onCreate: (label: string, definition: string) => void;
  onCancel: () => void;
}) {
  const [label, setLabel] = useState(initialLabel);
  const [definition, setDefinition] = useState('');
  return (
    <div className="space-y-2 p-2">
      <Input
        aria-label="Terme"
        value={label}
        onChange={event => setLabel(event.target.value)}
        className="h-8"
      />
      <Textarea
        autoFocus
        aria-label="Définition"
        placeholder="Définition pour un lecteur non spécialiste…"
        value={definition}
        onChange={event => setDefinition(event.target.value)}
        className="min-h-20 text-sm"
      />
      <div className="flex justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          Annuler
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={!label.trim() || !definition.trim()}
          onClick={() => onCreate(label, definition)}
        >
          Créer et marquer
        </Button>
      </div>
    </div>
  );
}

// ——— Variant A: toolbar button + term palette ———

function PaletteButton({ editor, glossary }: { editor: Editor; glossary: Glossary }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const active = editor.isActive('term');
  const disabled = editor.state.selection.empty && !active;

  const openPalette = () => {
    setQuery(selectedText(editor));
    setCreating(false);
    setOpen(true);
  };
  const choose = (termId: string) => {
    setOpen(false);
    applyTerm(editor, termId);
  };

  return (
    <>
      <Button
        type="button"
        variant={active ? 'secondary' : 'ghost'}
        size="sm"
        className="h-8 px-3"
        disabled={disabled}
        onClick={openPalette}
        title={disabled ? 'Sélectionnez un mot pour l’expliquer' : 'Expliquer un terme (glossaire)'}
      >
        <BookOpenText />
        <span className="text-xs">Terme</span>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Expliquer un terme"
        description="Liez les mots sélectionnés à un terme du glossaire."
      >
        {creating ? (
          <NewTermForm
            label={query}
            onCancel={() => setCreating(false)}
            onCreate={(label, definition) => choose(glossary.create(label, definition).id)}
          />
        ) : (
          <Command shouldFilter={false}>
            <CommandInput placeholder="Chercher un terme…" value={query} onValueChange={setQuery} />
            <CommandList>
              <CommandEmpty>Aucun terme.</CommandEmpty>
              {active && (
                <CommandGroup heading="Ce passage">
                  <CommandItem
                    onSelect={() => {
                      setOpen(false);
                      removeTerm(editor);
                    }}
                  >
                    <Trash2 /> Retirer le terme « {termById(glossary, currentTermId(editor))?.label}{' '}
                    »
                  </CommandItem>
                </CommandGroup>
              )}
              <CommandGroup heading="Glossaire">
                {glossary.terms
                  .filter(term => matches(term, query))
                  .map(term => (
                    <CommandItem
                      key={term.id}
                      value={term.id}
                      onSelect={() => choose(term.id)}
                      className="flex-col items-start gap-0.5"
                    >
                      <span className="flex items-center gap-2 font-medium">
                        {term.label}
                        {term.id === currentTermId(editor) && <Check className="size-3" />}
                      </span>
                      <span className="line-clamp-1 text-xs text-muted-foreground">
                        {term.definition}
                      </span>
                    </CommandItem>
                  ))}
              </CommandGroup>
              {query.trim() &&
                !glossary.terms.some(term => fold(term.label) === fold(query.trim())) && (
                  <CommandGroup>
                    <CommandItem onSelect={() => setCreating(true)}>
                      <Plus /> Créer le terme « {query.trim()} »
                    </CommandItem>
                  </CommandGroup>
                )}
            </CommandList>
          </Command>
        )}
      </CommandDialog>
    </>
  );
}

// ——— Variant B: bubble on the selection ———

function SelectionBubble({ editor, glossary }: { editor: Editor; glossary: Glossary }) {
  const [mode, setMode] = useState<'idle' | 'choose' | 'create'>('idle');
  const pinned = useRef(false);
  const [bubbleKey] = useState(() => new PluginKey('termBubble'));
  const bubbleOptions = useMemo(
    () => ({
      placement: 'bottom-start' as const,
      offset: 8,
      strategy: 'fixed' as const,
      shift: { padding: 16 },
    }),
    [],
  );
  const shouldShow = useCallback(
    ({ editor, from, to }: { editor: Editor; from: number; to: number }) =>
      pinned.current || (editor.isFocused && (from !== to || editor.isActive('term'))),
    [],
  );
  const setPinnedMode = (next: typeof mode) => {
    pinned.current = next !== 'idle';
    setMode(next);
    editor.view.dispatch(editor.state.tr.setMeta(bubbleKey, next === 'idle' ? 'hide' : 'show'));
  };
  const choose = (termId: string) => {
    applyTerm(editor, termId);
    setPinnedMode('idle');
  };

  const text = selectedText(editor);
  const term = termById(glossary, currentTermId(editor));
  const suggestions = glossary.terms.filter(candidate => matches(candidate, text)).slice(0, 4);

  return (
    <BubbleMenu
      editor={editor}
      pluginKey={bubbleKey}
      options={bubbleOptions}
      shouldShow={shouldShow}
      appendTo={toBody}
      className="z-50 rounded-lg border bg-popover p-1 text-popover-foreground shadow-md"
    >
      <div className="w-80">
        {mode === 'create' ? (
          <NewTermForm
            label={text}
            onCancel={() => setPinnedMode('choose')}
            onCreate={(label, definition) => choose(glossary.create(label, definition).id)}
          />
        ) : mode === 'choose' ? (
          <div className="space-y-1 p-1">
            <p className="px-1 text-xs text-muted-foreground">Lier « {text} » à :</p>
            {suggestions.map(candidate => (
              <button
                key={candidate.id}
                type="button"
                onClick={() => choose(candidate.id)}
                className="block w-full rounded-md px-2 py-1.5 text-left hover:bg-accent"
              >
                <span className="text-sm font-medium">{candidate.label}</span>
                <span className="line-clamp-1 text-xs text-muted-foreground">
                  {candidate.definition}
                </span>
              </button>
            ))}
            <div className="flex gap-1 pt-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setPinnedMode('create')}
              >
                <Plus /> Nouveau terme
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setPinnedMode('idle')}>
                <X />
              </Button>
            </div>
          </div>
        ) : editor.state.selection.empty && term ? (
          <div className="space-y-2 p-2">
            <p className="text-sm">
              <span className="font-semibold">{term.label}</span>
              <span className="text-muted-foreground"> — {term.definition}</span>
            </p>
            <div className="flex gap-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  editor.chain().extendMarkRange('term').run();
                  setPinnedMode('choose');
                }}
              >
                Changer
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => removeTerm(editor)}>
                <Trash2 /> Retirer
              </Button>
            </div>
          </div>
        ) : (
          <Button type="button" size="sm" variant="ghost" onClick={() => setPinnedMode('choose')}>
            <BookOpenText /> Expliquer ce terme
          </Button>
        )}
      </div>
    </BubbleMenu>
  );
}

// ——— Variant C: automatic suggestions in a side panel ———

function SuggestionPanel({ editor, glossary }: { editor: Editor; glossary: Glossary }) {
  const [ignored, setIgnored] = useState<string[]>([]);
  const found = glossary.terms
    .map(term => ({ term, occurrences: findOccurrences(editor, term) }))
    .filter(({ occurrences }) => occurrences.length > 0);
  const pending = found.filter(
    ({ term, occurrences }) =>
      !ignored.includes(term.id) && !occurrences.some(occurrence => occurrence.marked),
  );

  const show = ({ from, to }: Occurrence) =>
    editor.chain().focus().setTextSelection({ from, to }).scrollIntoView().run();
  const markFirst = (term: Term, occurrences: Occurrence[]) => {
    const [first] = occurrences;
    if (first)
      editor
        .chain()
        .focus()
        .setTextSelection({ from: first.from, to: first.to })
        .setMark('term', { termId: term.id })
        .run();
  };

  return (
    <aside className="space-y-4 rounded-lg border p-3 text-sm">
      <div>
        <h4 className="flex items-center gap-2 font-medium">
          <Sparkles className="size-4" /> Termes repérés
        </h4>
        <p className="text-xs text-muted-foreground">
          Mots du glossaire trouvés dans la notice et pas encore expliqués.
        </p>
      </div>
      {pending.length === 0 && <p className="text-xs text-muted-foreground">Rien à proposer.</p>}
      <ul className="space-y-2">
        {pending.map(({ term, occurrences }) => (
          <li key={term.id} className="rounded-md bg-muted/50 p-2">
            <button
              type="button"
              className="text-left font-medium hover:underline"
              onClick={() => occurrences[0] && show(occurrences[0])}
            >
              {term.label}
            </button>
            <span className="text-xs text-muted-foreground">
              {' '}
              · {occurrences.length} occurrence{occurrences.length > 1 && 's'}
            </span>
            <div className="mt-1 flex gap-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7"
                onClick={() => markFirst(term, occurrences)}
              >
                Expliquer la 1re
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-7"
                onClick={() => setIgnored(previous => [...previous, term.id])}
              >
                Ignorer
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {ignored.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Ignorés :{' '}
          {ignored.map(id => (
            <button
              key={id}
              type="button"
              className="mr-1 underline"
              onClick={() => setIgnored(previous => previous.filter(other => other !== id))}
            >
              {termById(glossary, id)?.label}
            </button>
          ))}
        </p>
      )}
      <p className="border-t pt-2 text-xs text-muted-foreground">
        Un terme absent du glossaire ? Sélectionnez-le, puis « Terme » dans la barre d’outils.
      </p>
    </aside>
  );
}

// ——— Shared state panel and the switcher ———

function StatePanel({ editor, glossary }: { editor: Editor; glossary: Glossary }) {
  const marks = markedTerms(editor);
  return (
    <details open className="rounded-lg border border-dashed p-3 text-xs">
      <summary className="cursor-pointer font-medium">
        État du prototype · {marks.length} terme{marks.length > 1 && 's'} marqué
        {marks.length > 1 && 's'} · glossaire de {glossary.terms.length} termes
      </summary>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => editor.commands.setContent(SAMPLE_NOTICE)}
        >
          Charger un texte d’exemple
        </Button>
      </div>
      <ul className="mt-2 space-y-1">
        {marks.map(mark => (
          <li key={`${mark.from}`}>
            « {mark.text} » →{' '}
            <strong>{termById(glossary, mark.termId)?.label ?? mark.termId}</strong>
          </li>
        ))}
      </ul>
      <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded bg-muted p-2">
        {editor
          .getHTML()
          .match(/<span data-term-id[^>]*>.*?<\/span>/g)
          ?.join('\n') ?? '(aucune balise de terme dans le HTML)'}
      </pre>
    </details>
  );
}

const VARIANTS = {
  A: 'Bouton + palette',
  B: 'Bulle sur la sélection',
  C: 'Suggestions automatiques',
} as const;

export function TermMarkingPrototype({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (value: string | null) => void;
}) {
  const glossary = useGlossary();
  const variant = usePrototypeVariant(VARIANTS);

  const layout = (editor: Editor, field: ReactNode) => (
    <div className="space-y-3">
      <div className={cn(variant === 'C' && 'grid gap-3 @2xl:grid-cols-[minmax(0,1fr)_16rem]')}>
        {field}
        {variant === 'B' && <SelectionBubble editor={editor} glossary={glossary} />}
        {variant === 'C' && <SuggestionPanel editor={editor} glossary={glossary} />}
      </div>
      <StatePanel editor={editor} glossary={glossary} />
      <PrototypeSwitcher variants={VARIANTS} current={variant} />
    </div>
  );

  return (
    <RichTextEditor
      label="Notice"
      value={value}
      onChange={onChange}
      prototype={{
        extensions: EXTENSIONS,
        toolbar:
          variant === 'B'
            ? undefined
            : editor => <PaletteButton editor={editor} glossary={glossary} />,
        render: layout,
      }}
    />
  );
}
