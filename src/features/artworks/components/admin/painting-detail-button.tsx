import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { Image } from '@/schemas/image';
import { type Editor, useEditorState } from '@tiptap/react';
import { ZoomIn } from 'lucide-react';
import { type PointerEvent, useState } from 'react';
import { type DetailRegion, drawnRegion, formatDetailRegion } from '../../lib/painting-detail';

type DetailImage = Pick<Image, 'id' | 'url' | 'alt'>;

/**
 * The notice editor's "Détail" button: it marks the selected words as a detail, a rectangle the
 * writer draws on one of the notice's images.
 */
export function PaintingDetailButton({
  editor,
  images,
}: {
  editor: Editor;
  images: readonly DetailImage[];
}) {
  const [open, setOpen] = useState(false);
  const empty = useEditorState({ editor, selector: ({ editor }) => editor.state.selection.empty });

  const save = (imageId: string, region: DetailRegion) => {
    setOpen(false);
    editor
      .chain()
      .focus()
      .setMark('paintingDetail', { imageId, region: formatDetailRegion(region) })
      .run();
  };

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-8 px-3"
        disabled={empty || images.length === 0}
        onClick={() => setOpen(true)}
        title="Montrer un détail de l’œuvre"
      >
        <ZoomIn />
        <span className="text-xs">Détail</span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Montrer un détail</DialogTitle>
            <DialogDescription>
              Choisissez une image, puis tracez le rectangle du détail.
            </DialogDescription>
          </DialogHeader>
          {open && <DetailDrawing images={images} onSave={save} onCancel={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

function DetailDrawing({
  images,
  onSave,
  onCancel,
}: {
  images: readonly DetailImage[];
  onSave: (imageId: string, region: DetailRegion) => void;
  onCancel: () => void;
}) {
  const [imageId, setImageId] = useState(images[0].id);
  const [start, setStart] = useState<{ x: number; y: number } | null>(null);
  const [region, setRegion] = useState<DetailRegion | null>(null);
  const image = images.find(({ id }) => id === imageId) ?? images[0];

  // The pointer's position in fractions of the image
  const point = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
  };

  return (
    <div className="min-w-0 space-y-4">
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
          alt={image.alt ?? ''}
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
