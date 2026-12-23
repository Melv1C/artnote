/** PROTOTYPE, throwaway. K, the chosen direction: the notices as an album, in today's colours. */
import { Link } from '@tanstack/react-router';

import { mainImage } from '@/features/artworks/lib/artwork-display';
import { noticeParams } from '@/features/artworks/lib/notice-slug';
import { NewNoticeTag } from '@/features/new-notices/components/new-notices';
import { cn } from '@/lib/utils';
import type { PublicArtwork } from '@/schemas/artwork/artwork';

const TILT = ['-rotate-[0.8deg]', 'rotate-[0.9deg]', 'rotate-[0.6deg]', '-rotate-[1deg]', 'rotate-[0.4deg]'];

const ratioOf = ({ images }: PublicArtwork) => {
  const image = mainImage(images)?.image;

  return image?.width && image.height ? image.height / image.width : 0.8;
};

/** Two columns, each notice under the shorter one: the latest stay on top on both sides. */
function columnsOf(artworks: PublicArtwork[]) {
  const columns = [0, 1].map(() => ({ height: 0, artworks: [] as PublicArtwork[] }));

  for (const artwork of artworks) {
    const [left, right] = columns;
    const shorter = right.height < left.height ? right : left;
    shorter.artworks.push(artwork);
    shorter.height += ratioOf(artwork) + 0.35;
  }

  return columns;
}

export function AlbumGrid({ artworks }: { artworks: PublicArtwork[] }) {
  return (
    <div className="-mx-1 flex max-w-3xl items-start gap-4">
      {columnsOf(artworks).map((column, side) => (
        <ul key={side} className="min-w-0 flex-1 space-y-4">
          {column.artworks.map((artwork, index) => {
            const image = mainImage(artwork.images)?.image;

            return (
              <li key={artwork.id} className={TILT[(index * 2 + side) % TILT.length]}>
                <Link
                  to="/artworks/$artworkId/$slug"
                  params={noticeParams(artwork)}
                  className={cn(
                    'block bg-card p-2 pb-3 shadow-[0_1px_2px_rgb(40_30_60/.14),0_6px_16px_-6px_rgb(40_30_60/.3)] outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  )}
                >
                  {image && (
                    <img
                      src={image.url}
                      alt=""
                      width={image.width ?? undefined}
                      height={image.height ?? undefined}
                      loading={index < 2 ? 'eager' : 'lazy'}
                      className="w-full"
                    />
                  )}
                  <span className="flex justify-center empty:hidden [&>*]:mt-2">
                    <NewNoticeTag notice={artwork} />
                  </span>
                  <h2 className="work-title px-1 pt-2 text-center text-[1.05rem]/tight text-balance">
                    {artwork.title}
                  </h2>
                </Link>
              </li>
            );
          })}
        </ul>
      ))}
    </div>
  );
}
