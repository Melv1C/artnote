import { Link, createFileRoute } from '@tanstack/react-router';

import { fetchPublishedExhibitions } from '@/features/exhibitions/actions/exhibition-queries';
import { ExhibitionCover } from '@/features/exhibitions/components/exhibition-cover';
import { pageMeta } from '@/lib/seo';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/expositions/')({
  loader: async () => fetchPublishedExhibitions(),
  head: () => ({
    meta: pageMeta(
      pageTitle('Expositions'),
      'Des séries de textes sur des œuvres, à lire de l’introduction à la conclusion.',
    ),
  }),
  component: ExhibitionsPage,
});

function ExhibitionsPage() {
  const exhibitions = Route.useLoaderData();

  return (
    <div className="page-width pt-6 pb-10 md:pt-12">
      <header className="mb-8 max-w-2xl">
        <h1 className="font-serif text-4xl font-medium tracking-tight md:text-5xl">Expositions</h1>
        <p className="mt-2 text-muted-foreground md:text-lg">
          Des séries de textes sur des œuvres, à lire de l’introduction à la conclusion.
        </p>
      </header>

      {exhibitions.length === 0 ? (
        <p className="text-muted-foreground">Aucune exposition publiée pour l’instant.</p>
      ) : (
        <ul aria-label="Expositions" className="grid gap-4 md:grid-cols-2">
          {exhibitions.map(exhibition => (
            <li key={exhibition.id}>
              <Link
                to="/expositions/$exhibitionId"
                params={{ exhibitionId: exhibition.id }}
                className="block space-y-4 rounded-xl border bg-card p-6 font-serif text-xl hover:underline"
              >
                <ExhibitionCover exhibition={exhibition} />
                <p>{exhibition.title}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
