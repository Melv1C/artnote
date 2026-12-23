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

function PaintingSection({ item, title }: { item: ExhibitionItem; title: string }) {
  const headingId = `${item.id}-title`;
  const images = item.image ? [item.image] : [];

  const [viewer, setViewer] = useState<{ open: boolean; detail?: PaintingDetail }>({
    open: false,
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
                onClick={() => setViewer({ open: true })}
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
          {item.text && (
            <NoticeTextViewer
              content={item.text}
              terms={[]}
              imageIds={images.map(({ id }) => id)}
              onOpenDetail={detail => setViewer({ open: true, detail })}
            />
          )}
        </div>
      </div>
      <ImageViewer
        title={title}
        images={images}
        open={viewer.open}
        startIndex={0}
        detail={viewer.detail}
        onOpenChange={open => setViewer(v => ({ ...v, open }))}
      />
    </section>
  );
}
