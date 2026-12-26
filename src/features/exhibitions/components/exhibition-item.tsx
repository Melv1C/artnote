import { Expand, MapPin } from 'lucide-react';
import { useState } from 'react';

import { ImageCredits } from '@/components/image-credits';
import { ImageViewer } from '@/components/image-viewer/image-viewer';
import { NoticeTextViewer } from '@/components/notice-text/notice-text-viewer';
import { Painting } from '@/components/painting';
import { RichTextViewer } from '@/components/rich-text/rich-text-viewer';
import { artistNames } from '@/features/artworks/lib/artwork-display';
import type { PaintingDetail } from '@/features/artworks/lib/painting-detail';
import { placeLocality } from '@/features/places/lib/place-display';
import { cn } from '@/lib/utils';
import type { ExhibitionItem } from '@/schemas/exhibition/item';
import type { Image } from '@/schemas/image/image';
import type { PublicTerm } from '@/schemas/term/term';

/**
 * One painting or text of an exhibition as readers see it. Its element's id is its anchor. Where
 * there is room, the painting stays in view beside its text, as on a notice.
 */
export function ExhibitionItemSection({ item }: { item: ExhibitionItem }) {
  return item.title === null ? (
    <div id={item.id}>
      <RichTextViewer content={item.text} variant="reading" />
    </div>
  ) : (
    <PaintingSection item={item} title={item.title} />
  );
}

/** A painting beside its text, which opens the images full screen. */
export function PaintingSection({
  item,
  title,
  images: gallery,
  terms,
  children,
}: {
  item: ExhibitionItem;
  title: string;
  /** What the viewer shows, `item.image` first; `item.image` alone when left out */
  images?: readonly Image[];
  /** The glossary terms the text marks */
  terms?: readonly PublicTerm[];
  /** Between the painting's cartel and its text */
  children?: React.ReactNode;
}) {
  const headingId = `${item.id}-title`;
  const images = gallery ?? (item.image ? [item.image] : []);

  const [viewer, setViewer] = useState<{ open: boolean; index: number; detail?: PaintingDetail }>({
    open: false,
    index: 0,
  });

  const openDetail = (detail: PaintingDetail) =>
    setViewer({
      open: true,
      index: images.findIndex(({ id }) => id === detail.imageId),
      detail,
    });

  return (
    <section id={item.id} aria-labelledby={headingId} className="@container">
      <div
        className={cn(
          'space-y-5',
          item.image && '@4xl:grid @4xl:grid-cols-notice @4xl:gap-12 @4xl:space-y-0',
        )}
      >
        {item.image && (
          <figure className="@4xl:sticky @4xl:top-0 @4xl:self-start">
            <div className="-mx-4 sm:mx-0 sm:overflow-hidden sm:rounded-2xl @4xl:h-sheet-painting">
              <button
                type="button"
                onClick={() => setViewer({ open: true, index: 0 })}
                className="relative block size-full cursor-zoom-in outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                aria-label="Agrandir l’image"
              >
                <Painting
                  image={item.image}
                  title={title}
                  className="size-full px-6 py-8 sm:p-10"
                  imgClassName="max-h-stage @4xl:max-h-full"
                />
                <span className="absolute right-2 bottom-1 flex size-7 items-center justify-center rounded-full bg-background/80 text-foreground shadow-sm backdrop-blur-sm sm:right-3 sm:bottom-3 sm:size-9">
                  <Expand className="size-4" aria-hidden="true" />
                </span>
              </button>
            </div>
            {(item.legend || item.source) && (
              <figcaption className="space-y-1 pt-3 text-sm text-muted-foreground">
                <ImageCredits legend={item.legend} source={item.source} />
              </figcaption>
            )}
          </figure>
        )}
        <div className="space-y-5">
          <header className="space-y-1">
            <h2 id={headingId} className="work-title text-3xl tracking-tight">
              {title}
            </h2>
            {item.artists.length > 0 && (
              <p className="font-semibold">{artistNames(item.artists)}</p>
            )}
            {item.place && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="size-4 shrink-0" aria-hidden="true" />
                {[item.place.name, placeLocality(item.place)].filter(Boolean).join(', ')}
              </p>
            )}
          </header>
          {children}
          {item.text && (
            <NoticeTextViewer
              content={item.text}
              terms={terms ?? []}
              imageIds={images.map(({ id }) => id)}
              onOpenDetail={openDetail}
            />
          )}
        </div>
      </div>
      <ImageViewer
        title={title}
        images={images}
        open={viewer.open}
        startIndex={viewer.index}
        detail={viewer.detail}
        onOpenChange={open => setViewer(v => ({ ...v, open }))}
      />
    </section>
  );
}
