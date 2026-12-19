import { Link } from '@tanstack/react-router';

import type { PublicArtworkDetail } from '@/schemas/artwork/artwork';

/** The published exhibitions a notice belongs to. Nothing without one. */
export function NoticeExhibitions({
  exhibitions,
}: {
  exhibitions: PublicArtworkDetail['exhibitionItems'];
}) {
  if (exhibitions.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="exhibitions-heading" className="mt-10">
      <h2 id="exhibitions-heading" className="font-serif text-xl font-medium">
        Cette œuvre figure dans…
      </h2>
      <ul className="mt-3 space-y-2">
        {exhibitions.map(({ id, title }) => (
          <li key={id}>
            <Link
              to="/expositions/$exhibitionId"
              params={{ exhibitionId: id }}
              className="underline underline-offset-4 hover:text-primary"
            >
              {title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
