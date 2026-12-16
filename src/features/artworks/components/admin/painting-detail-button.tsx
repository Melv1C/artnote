import { type Editor, useEditorState } from '@tiptap/react';
import { Pencil, Trash2, ZoomIn } from 'lucide-react';
import { type PointerEvent, useEffect, useState } from 'react';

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
import { PaintingDetailMark } from '@/features/artworks/components/notice-marks';
import {
  type DetailRegion,
  drawnRegion,
  formatDetailRegion,
  parseDetailRegion,
} from '@/features/artworks/lib/painting-detail';
import { TermMark } from '@/features/terms/components/term-mark';
import { cn } from '@/lib/utils';

import { type DetailImage, detailImagesKey } from './broken-details';

declare module 'react' {
  interface CSSProperties {
    '--region-x'?: string;
    '--region-y'?: string;
    '--region-w'?: string;
    '--region-h'?: string;
  }
}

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
  const imageIds = images.map(({ id }) => id).join(',');

  useEffect(() => {
    const ids = new Set(imageIds.split(','));

    editor.view.dispatch(editor.state.tr.setMeta(detailImagesKey, ids));
  }, [editor, imageIds]);

  const { active, overlaps, empty } = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      const { from, to, empty: isEmpty } = current.state.selection;
      const { term, paintingDetail } = current.schema.marks;
      const onDetail = current.isActive(PaintingDetailMark.name);

      return {
        active: onDetail,
        overlaps:
          current.isActive(TermMark.name) ||
          current.state.doc.rangeHasMark(from, to, term) ||
          (!onDetail && current.state.doc.rangeHasMark(from, to, paintingDetail)),
        empty: isEmpty,
      };
    },
  });

  const current: Record<string, unknown> | undefined = active
    ? editor.getAttributes(PaintingDetailMark.name)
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
            <DropdownMenuItem
              onSelect={() => {
                void remove();
              }}
            >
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

const point = (event: PointerEvent<HTMLElement>) => {
  const box = event.currentTarget.getBoundingClientRect();

  return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
};

function DetailDrawing({
  images,
  initial,
  onSave,
  onCancel,
}: {
  images: readonly DetailImage[];
  initial?: Record<string, unknown>;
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
        className="relative mx-auto w-fit cursor-crosshair touch-none overflow-hidden select-none"
        onPointerDown={event => {
          event.preventDefault();

          event.currentTarget.setPointerCapture(event.pointerId);

          setStart(point(event));

          setRegion(null);
        }}
        onPointerMove={event => {
          if (start) {
            setRegion(drawnRegion(start, point(event)));
          }
        }}
        onPointerUp={() => setStart(null)}
        onPointerCancel={() => setStart(null)}
      >
        <img
          src={image.url}
          alt={image.alt || `Image ${imageIndex + 1} sur ${images.length}`}
          draggable={false}
          className="block max-h-stage w-auto max-w-full"
        />
        {region && (
          <div
            className="pointer-events-none absolute top-(--region-y) left-(--region-x) h-(--region-h) w-(--region-w) border-2 border-primary bg-primary/15 shadow-scrim"
            style={{
              '--region-x': `${region.x * 100}%`,
              '--region-y': `${region.y * 100}%`,
              '--region-w': `${region.w * 100}%`,
              '--region-h': `${region.h * 100}%`,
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
          onClick={() => {
            if (region) {
              onSave(image.id, region);
            }
          }}
        >
          Enregistrer le détail
        </Button>
      </DialogFooter>
    </div>
  );
}
