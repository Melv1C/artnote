import type { Editor } from '@tiptap/react';
import {
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Link as LinkIcon,
  Redo,
  Type,
  Undo,
  Unlink,
} from 'lucide-react';
import { Fragment, type ReactElement } from 'react';

import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { linkHref } from '@/lib/text/rich-text-links';

import type { RichTextFeature } from './formatting';
import { ALIGNMENTS, BLOCK_BUTTONS, MARK_BUTTONS, type ToggleButton } from './toolbar-buttons';

const HEADINGS = [
  { level: 1, title: 'Titre 1', icon: <Heading1 className="size-5" /> },
  { level: 2, title: 'Titre 2', icon: <Heading2 className="size-4.5" /> },
  { level: 3, title: 'Titre 3', icon: <Heading3 /> },
] as const;

/** The buttons of `features`, then the field's own `tools`, in groups set apart by a line. */
export function Toolbar({
  editor,
  features,
  tools,
}: {
  editor: Editor;
  features: readonly RichTextFeature[];
  tools?: (editor: Editor) => ReactElement[];
}) {
  const has = (feature: RichTextFeature) => features.includes(feature);
  const marks = MARK_BUTTONS.filter(({ feature }) => has(feature));
  const blocks = BLOCK_BUTTONS.filter(({ feature }) => has(feature));

  const groups = [
    <HistoryButtons key="history" editor={editor} />,
    has('headings') && <HeadingButtons key="headings" editor={editor} />,
    marks.length > 0 && <ToggleButtons key="marks" editor={editor} buttons={marks} />,
    has('highlight') && <HighlightButton key="highlight" editor={editor} />,
    has('alignment') && <AlignmentButtons key="alignment" editor={editor} />,
    blocks.length > 0 && <ToggleButtons key="blocks" editor={editor} buttons={blocks} />,
    has('link') && <LinkButtons key="link" editor={editor} />,
    has('footnotes') && <FootnoteButton key="footnotes" editor={editor} />,
    ...(tools?.(editor) ?? []),
  ].filter(group => group !== false);

  return (
    <div className="border-b p-2">
      <div className="flex flex-wrap items-center gap-2">
        {groups.map((group, index) => (
          <Fragment key={group.key}>
            {index > 0 && <Separator orientation="vertical" className="h-6" />}
            {group}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

function HistoryButtons({ editor }: { editor: Editor }) {
  return (
    <div className="flex items-center">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => {
          editor.chain().focus().undo().run();
        }}
        disabled={!editor.can().undo()}
        className="size-8 p-0"
        title="Annuler"
      >
        <Undo />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => {
          editor.chain().focus().redo().run();
        }}
        disabled={!editor.can().redo()}
        className="size-8 p-0"
        title="Rétablir"
      >
        <Redo />
      </Button>
    </div>
  );
}

function HeadingButtons({ editor }: { editor: Editor }) {
  const active = HEADINGS.find(({ level }) => editor.isActive('heading', { level }));

  return (
    <ToggleGroup
      type="single"
      value={active ? String(active.level) : 'p'}
      onValueChange={value => {
        const heading = HEADINGS.find(({ level }) => String(level) === value);

        if (heading) {
          editor.chain().focus().setHeading({ level: heading.level }).run();
        } else if (value === 'p') {
          editor.chain().focus().setParagraph().run();
        }
      }}
      size="sm"
      variant="framed"
    >
      <ToggleGroupItem value="p" className="h-8 px-3" title="Paragraphe">
        <Type />
      </ToggleGroupItem>
      {HEADINGS.map(({ level, title, icon }) => (
        <ToggleGroupItem key={level} value={String(level)} className="h-8 px-3" title={title}>
          {icon}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

function ToggleButtons({ editor, buttons }: { editor: Editor; buttons: ToggleButton[] }) {
  const active = buttons.filter(button => editor.isActive(button.name)).map(({ name }) => name);

  return (
    <ToggleGroup
      type="multiple"
      value={active}
      onValueChange={values => {
        const pressed = buttons.find(({ name }) => values.includes(name) !== active.includes(name));

        pressed?.toggle(editor);
      }}
      size="sm"
      variant="framed"
    >
      {buttons.map(({ name, title, icon: Icon }) => (
        <ToggleGroupItem key={name} value={name} className="h-8 px-3" title={title}>
          <Icon />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

function HighlightButton({ editor }: { editor: Editor }) {
  return (
    <Button
      type="button"
      variant={editor.isActive('highlight') ? 'secondary' : 'ghost'}
      size="sm"
      onClick={() => {
        editor.chain().focus().toggleHighlight().run();
      }}
      className="h-8 px-3"
      title="Surligner"
    >
      <Highlighter />
    </Button>
  );
}

function AlignmentButtons({ editor }: { editor: Editor }) {
  return (
    <ToggleGroup
      type="single"
      value={ALIGNMENTS.find(({ value }) => editor.isActive({ textAlign: value }))?.value ?? 'left'}
      onValueChange={value => {
        if (value) {
          editor.chain().focus().setTextAlign(value).run();
        }
      }}
      size="sm"
      variant="framed"
    >
      {ALIGNMENTS.map(({ value, title, icon: Icon }) => (
        <ToggleGroupItem key={value} value={value} className="h-8 px-3" title={title}>
          <Icon />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

function LinkButtons({ editor }: { editor: Editor }) {
  const addLink = () => {
    // oxlint-disable-next-line eslint/no-alert -- the browser's own dialog is this button's interface
    const href = linkHref(globalThis.prompt('URL du lien:') ?? '');

    if (href) {
      editor.chain().focus().extendMarkRange('link').setLink({ href }).run();
    }
  };

  return (
    <div className="flex items-center rounded-md border">
      <Button
        type="button"
        variant={editor.isActive('link') ? 'ghost-active' : 'ghost'}
        size="sm"
        shape="joined-start"
        onClick={addLink}
        className="h-8 px-3"
        title="Ajouter/Modifier un lien"
      >
        <LinkIcon />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        shape="joined-end"
        onClick={() => {
          editor.chain().focus().unsetLink().run();
        }}
        disabled={!editor.isActive('link')}
        className="h-8 px-3"
        title="Supprimer le lien"
      >
        <Unlink />
      </Button>
    </div>
  );
}

function FootnoteButton({ editor }: { editor: Editor }) {
  return (
    <Button
      type="button"
      variant={editor.isActive('footnote') ? 'secondary' : 'ghost'}
      size="sm"
      onClick={() => {
        editor.commands.addFootnote();
      }}
      className="h-8 px-3"
      title="Ajouter une note de bas de page"
    >
      <span className="text-sm font-medium">A</span>
      <sup className="ml-0.5 text-xs font-bold">1</sup>
    </Button>
  );
}
