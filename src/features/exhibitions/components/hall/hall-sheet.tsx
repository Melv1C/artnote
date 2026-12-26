import { Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { usePublishedArtwork } from '@/features/artworks/hooks/use-published-artwork';
import { galleryOrder } from '@/features/artworks/lib/artwork-display';
import { noticeParams } from '@/features/artworks/lib/notice-slug';
import { PaintingSection } from '@/features/exhibitions/components/exhibition-item';
import { ReadingSheet } from '@/features/exhibitions/components/reading-sheet';
import type { HallNotice } from '@/schemas/artwork/hall';

/** The notice of the painting the visitor stands before, to read over « La salle ». */
export function HallSheet({
  notice,
  open,
  onClose,
}: {
  notice: HallNotice;
  open: boolean;
  onClose: () => void;
}) {
  const { id, title, artists, image } = notice;
  const { data: artwork, isPending, isError } = usePublishedArtwork(id);
  const images = galleryOrder(artwork?.images ?? []);

  return (
    <ReadingSheet
      title={title}
      description="La notice de l’œuvre"
      open={open}
      wide
      onClose={onClose}
    >
      <PaintingSection
        title={title}
        item={{
          id: `notice-${id}`,
          title,
          artists,
          image,
          text: artwork?.notice ?? null,
          place: artwork?.place ?? null,
          legend: images.at(0)?.legend ?? null,
          source: images.at(0)?.source ?? null,
        }}
        images={artwork ? images.map(attached => attached.image) : [image]}
        terms={artwork?.terms}
      >
        <Button asChild variant="outline" shape="pill">
          <Link to="/artworks/$artworkId/$slug" params={noticeParams(notice)}>
            Voir la page de la notice
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
        {isPending && <Skeleton className="h-60 w-full" />}
        {isError && <p>Le texte de la notice n’a pas pu être chargé.</p>}
      </PaintingSection>
    </ReadingSheet>
  );
}
