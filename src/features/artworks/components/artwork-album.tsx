import { Link } from '@tanstack/react-router';

import { Painting } from '@/components/painting';
import { Skeleton } from '@/components/ui/skeleton';
import { mainImage } from '@/features/artworks/lib/artwork-display';
import { noticeParams } from '@/features/artworks/lib/notice-slug';
import { NewNoticeTag } from '@/features/new-notices/components/new-notices';
import { skeletonKeys } from '@/lib/skeleton-keys';
import { cn } from '@/lib/utils';
import type { PublicArtwork } from '@/schemas/artwork/artwork';

/** Notices as the slightly tilted cards of an album, two to four a row, each painting whole. */
export function ArtworkAlbum({ artworks }: { artworks: PublicArtwork[] }) {
  return (
    <ul className="album">
      {artworks.map((artwork, index) => (
        <li key={artwork.id}>
          <AlbumCard artwork={artwork} priority={index < 2} />
        </li>
      ))}
    </ul>
  );
}

function AlbumCard({ artwork, priority }: { artwork: PublicArtwork; priority: boolean }) {
  const image = mainImage(artwork.images)?.image;

  return (
    <Link
      to="/artworks/$artworkId/$slug"
      params={noticeParams(artwork)}
      className="group block bg-card p-2 pb-3 text-center shadow-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <Painting
        image={image}
        title={artwork.title}
        priority={priority}
        decorative
        className={cn(!image && 'aspect-4/3')}
        imgClassName="w-full shadow-none"
      />
      <div className="space-y-1 px-1 pt-2">
        <NewNoticeTag notice={artwork} />
        <h2 className="work-title text-lg/tight decoration-primary/40 decoration-1 underline-offset-4 group-hover:underline">
          {artwork.title}
        </h2>
      </div>
    </Link>
  );
}

export function ArtworkAlbumSkeleton() {
  return (
    <div aria-busy="true" aria-label="Chargement des notices">
      <Skeleton className="mb-6 h-4 w-32" />
      <div className="album">
        {skeletonKeys(8).map((key, index) => (
          <div key={key} className="space-y-3 bg-card p-2 pb-3 shadow-md">
            <Skeleton
              className={cn('w-full rounded-none', index % 3 === 0 ? 'aspect-3/4' : 'aspect-4/3')}
            />
            <Skeleton className="mx-auto h-4 w-3/4" />
          </div>
        ))}
      </div>
    </div>
  );
}
