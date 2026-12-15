import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type { Image } from '@/schemas/image/image';
import { TermMark } from '@/features/terms/components/term-mark';
import { PaintingDetailMark } from '../notice-marks';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { type Editor, Extension, useEditorState } from '@tiptap/react';
import { Pencil, Trash2, ZoomIn } from 'lucide-react';
import { type PointerEvent, useEffect, useState } from 'react';
import {
  type DetailRegion,
  drawnRegion,
  formatDetailRegion,
  parseDetailRegion,
} from '../../lib/painting-detail';

export type DetailImage = Pick<Image, 'id' | 'url' | 'alt'>;

// The notice's current images, which the button sends in a transaction's meta
const detailImagesKey = new PluginKey<ReadonlySet<string>>('detailImages');

/** In the editor, marks a detail whose image left the notice as broken: the writer edits or removes it. */
export const BrokenDetails = Extension.create({
  name: 'brokenDetails',
  addProseMirrorPlugins: () => [
    new Plugin<ReadonlySet<string>>({
      key: detailImagesKey,
      state: {
        init: () => new Set(),
        apply: (tr, imageIds) => tr.getMeta(detailImagesKey) ?? imageIds,
      },
      props: {
        decorations: state => {
          const imageIds = detailImagesKey.getState(state);
          const broken: Decoration[] = [];
          state.doc.descendants((node, pos) => {
            const mark = node.marks.find(({ type }) => type.name === PaintingDetailMark.name);
            if (mark && !imageIds?.has(mark.attrs.imageId as string))
              broken.push(
                Decoration.inline(pos, pos + node.nodeSize, {
                  class: 'text-destructive line-through',
                  title: 'Image retirée de la notice : modifiez ou retirez ce détail',
                }),
              );
          });
          return DecorationSet.create(state.doc, broken);
        },
      },
    }),
  ],
});

/**
 * The notice editor's "Détail" button: it marks the selected words as a detail, a rectangle the
 * writer draws on one of the notice's images. On a detail mark, it edits or removes it.
 */
export function PaintingDetailButton({
  editor,
  images,
}: {
  editor: Editor;
  images: readonly DetailImage[];
}) {
  const [open, setOpen] = useState(false);
  const imageIds = images.map(({ id }) => id).join();
  useEffect(() => {
    editor.view.dispatch(editor.state.tr.setMeta(detailImagesKey, new Set(imageIds.split(','))));
  }, [editor, imageIds]);
  const { active, overlaps, empty } = useEditorState({
    editor,
    selector: ({ editor }) => {
      const { from, to, empty } = editor.state.selection;
      const { term, paintingDetail } = editor.schema.marks;
      const active = editor.isActive(PaintingDetailMark.name);
      return {
        active,
        // A selection that only partly covers a term or a detail counts: a detail would split it
        overlaps:
          editor.isActive(TermMark.name) ||
          editor.state.doc.rangeHasMark(from, to, term) ||
          (!active && editor.state.doc.rangeHasMark(from, to, paintingDetail)),
        empty,
      };
    },
  });
  const current = active
    ? (editor.getAttributes(PaintingDetailMark.name) as { imageId: string; region: string })
    : undefined;

  const save = (imageId: string, region: DetailRegion) => {
    setOpen(false);
    editor
      .chain()
      .focus()
      .extendMarkRange(PaintingDetailMark.name)
      .setMark(PaintingDetailMark.name, { imageId, region: formatDetailRegion(region) })
      .run();
  };
  const remove = () =>
    editor
      .chain()
      .focus()
      .extendMarkRange(PaintingDetailMark.name)
      .unsetMark(PaintingDetailMark.name)
      .run();

  const button = (
    <Button
      type="button"
      variant={active ? 'secondary' : 'ghost'}
      size="sm"
      className="h-8 px-3"
      disabled={overlaps || (!active && (empty || images.length === 0))}
      onClick={active ? undefined : () => setOpen(true)}
      title="Montrer un détail de l’œuvre"
    >
      <ZoomIn />
      <span className="text-xs">Détail</span>
    </Button>
  );

  return (
    <>
      {active ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>{button}</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem disabled={images.length === 0} onSelect={() => setOpen(true)}>
              <Pencil /> Modifier le détail
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={remove}>
              <Trash2 /> Retirer le détail
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        button
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Montrer un détail</DialogTitle>
            <DialogDescription>
              Choisissez une image, puis tracez le rectangle du détail.
            </DialogDescription>
          </DialogHeader>
          {open && (
            <DetailDrawing
              images={images}
              initial={current}
              onSave={save}
              onCancel={() => setOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function DetailDrawing({
  images,
  initial,
  onSave,
  onCancel,
}: {
  images: readonly DetailImage[];
  /** The detail being edited; its image may have left the notice */
  initial?: { imageId: string; region: string };
  onSave: (imageId: string, region: DetailRegion) => void;
  onCancel: () => void;
}) {
  const kept = images.find(({ id }) => id === initial?.imageId);
  const [imageId, setImageId] = useState(kept?.id ?? images[0].id);
  const [start, setStart] = useState<{ x: number; y: number } | null>(null);
  const [region, setRegion] = useState(kept ? parseDetailRegion(initial?.region) : null);
  const imageIndex = Math.max(
    images.findIndex(({ id }) => id === imageId),
    0,
  );
  const image = images[imageIndex];

  // The pointer's position in fractions of the image
  const point = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
  };

  return (
    <div className="min-w-0 space-y-4">
      {initial && !kept && (
        <p role="alert" className="text-sm text-destructive">
          L’image de ce détail a été retirée de la notice. Choisissez une image et tracez le
          rectangle à nouveau.
        </p>
      )}
      <div className="flex gap-2 overflow-x-auto">
        {images.map((option, index) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={option.id === imageId}
            aria-label={`Image ${index + 1}`}
            onClick={() => {
              setImageId(option.id);
              setRegion(null);
            }}
            className={cn(
              'shrink-0 overflow-hidden rounded-md border-2',
              option.id === imageId ? 'border-primary' : 'border-transparent opacity-60',
            )}
          >
            <img src={option.url} alt="" className="size-14 object-cover" />
          </button>
        ))}
      </div>
      <div
        className="relative mx-auto w-fit cursor-crosshair overflow-hidden touch-none select-none"
        onPointerDown={event => {
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          setStart(point(event));
          setRegion(null);
        }}
        onPointerMove={event => start && setRegion(drawnRegion(start, point(event)))}
        onPointerUp={() => setStart(null)}
        onPointerCancel={() => setStart(null)}
      >
        <img
          src={image.url}
          alt={image.alt || `Image ${imageIndex + 1} sur ${images.length}`}
          draggable={false}
          className="block max-h-[60vh] w-auto max-w-full"
        />
        {region && (
          <div
            className="pointer-events-none absolute border-2 border-primary bg-primary/15 shadow-[0_0_0_9999px_rgb(0_0_0/0.4)]"
            style={{
              left: `${region.x * 100}%`,
              top: `${region.y * 100}%`,
              width: `${region.w * 100}%`,
              height: `${region.h * 100}%`,
            }}
          />
        )}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Annuler
        </Button>
        <Button
          type="button"
          disabled={!region || region.w === 0 || region.h === 0 || start !== null}
          onClick={() => region && onSave(image.id, region)}
        >
          Enregistrer le détail
        </Button>
      </DialogFooter>
    </div>
  );
}
