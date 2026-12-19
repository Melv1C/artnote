import { Link } from '@tanstack/react-router';

import { Painting } from '@/components/painting';
import { artistNames, cartelLine, mainImage } from '@/features/artworks/lib/artwork-display';
import type { NoticeSearch } from '@/features/artworks/lib/neighbours';
import { noticeParams } from '@/features/artworks/lib/notice-slug';
import { NewNoticeTag } from '@/features/new-notices/components/new-notices';
import type { PublicArtwork } from '@/schemas/artwork/artwork';

interface ArtworkCardProps {
  artwork: PublicArtwork;
  /** The first cards of a list load their image at once */
  priority?: boolean;
  /** The title's heading level: 2 in a page's list, 3 under a section heading */
  headingLevel?: 2 | 3;
  /** The list the card is in, for the notice's previous and next links */
  search?: NoticeSearch;
}

/**
 * A notice in a list: the painting on its wall, then its cartel (the museum label): artist, title
 * in italics, date and place.
 */
export function ArtworkCard({ artwork, priority, headingLevel = 2, search }: ArtworkCardProps) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  const { title, images, artists } = artwork;
  const artist = artistNames(artists);
  const dateAndPlace = cartelLine(artwork, ['year', 'place']);

  return (
    <Link
      to="/artworks/$artworkId/$slug"
      params={noticeParams(artwork)}
      search={search}
      className="group flex flex-col rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      <Painting
        image={mainImage(images)?.image}
        title={title}
        priority={priority}
        decorative
        className="aspect-4/3 rounded-2xl p-5 transition-colors duration-300 group-hover:bg-accent sm:p-8"
        imgClassName="transition-transform duration-500 ease-out group-hover:scale-102"
      />
      <div className="space-y-1 px-1 pt-4">
        <NewNoticeTag notice={artwork} />
        {artist && <p className="text-sm font-semibold text-foreground">{artist}</p>}
        <Heading className="work-title text-card-title/snug text-foreground decoration-primary/40 decoration-1 underline-offset-4 group-hover:underline">
          {title}
        </Heading>
        {dateAndPlace && <p className="text-sm text-muted-foreground">{dateAndPlace}</p>}
      </div>
    </Link>
  );
}
