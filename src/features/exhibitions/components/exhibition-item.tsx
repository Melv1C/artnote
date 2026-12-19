import { Link } from '@tanstack/react-router';
import { BookOpen, MapPin } from 'lucide-react';
import { useState } from 'react';

import { ImageCredits } from '@/components/image-credits';
import { ImageViewer } from '@/components/image-viewer/image-viewer';
import { NoticeTextViewer } from '@/components/notice-text/notice-text-viewer';
import { Painting } from '@/components/painting';
import { Button } from '@/components/ui/button';
import { artistNames } from '@/features/artworks/lib/artwork-display';
import { noticeParams } from '@/features/artworks/lib/notice-slug';
import type { PaintingDetail } from '@/features/artworks/lib/painting-detail';
import { placeLocality } from '@/features/places/lib/place-display';
import type { ExhibitionItem } from '@/schemas/exhibition/item';

/** One painting of an exhibition as readers see it. Its section's id is its anchor. */
export function ExhibitionItemSection({ item }: { item: ExhibitionItem }) {
  const headingId = `${item.id}-title`;
  const images = item.image ? [item.image] : [];

  const [viewer, setViewer] = useState<{ open: boolean; detail?: PaintingDetail }>({
    open: false,
  });

  return (
    <section id={item.id} aria-labelledby={headingId} className="space-y-5">
      {item.image && (
        <figure>
          <Painting
            image={item.image}
            title={item.title}
            className="-mx-4 px-6 py-8 sm:mx-0 sm:rounded-2xl sm:p-10"
            imgClassName="max-h-stage"
          />
          {(item.legend || item.source) && (
            <figcaption className="space-y-1 pt-3 text-sm text-muted-foreground">
              <ImageCredits legend={item.legend} source={item.source} />
            </figcaption>
          )}
        </figure>
      )}
      <header className="space-y-1">
        <h2 id={headingId} className="work-title text-3xl tracking-tight">
          {item.title}
        </h2>
        {item.artists.length > 0 && <p className="font-semibold">{artistNames(item.artists)}</p>}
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
      {item.artwork && (
        <Button asChild size="sm" variant="outline" shape="pill">
          <Link
            to="/artworks/$artworkId/$slug"
            params={noticeParams(item.artwork)}
            search={{ item: item.id }}
          >
            <BookOpen />
            Lire la notice
          </Link>
        </Button>
      )}
      <ImageViewer
        title={item.title}
        images={images}
        open={viewer.open}
        startIndex={0}
        detail={viewer.detail}
        onOpenChange={open => setViewer(v => ({ ...v, open }))}
      />
    </section>
  );
}
