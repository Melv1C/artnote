import { createFileRoute } from '@tanstack/react-router';

import { NotFound } from '@/components/layout/not-found';
import { RichTextViewer } from '@/components/ui/rich-text-editor';
import { fetchPublishedExhibition } from '@/features/exhibitions/actions/exhibition-queries';
import { ExhibitionCover } from '@/features/exhibitions/components/exhibition-cover';
import { ExhibitionItemSection } from '@/features/exhibitions/components/exhibition-item';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/expositions/$exhibitionId')({
  loader: async ({ params }) => fetchPublishedExhibition({ data: params.exhibitionId }),
  head: ({ loaderData }) => ({ meta: [{ title: pageTitle(loaderData?.title ?? 'Exposition') }] }),
  notFoundComponent: NotFound,
  component: ExhibitionPage,
});

function ExhibitionPage() {
  const exhibition = Route.useLoaderData();

  return (
    <article className="page-width mx-auto max-w-3xl space-y-10 pt-6 pb-10 md:pt-12">
      <h1 className="font-serif text-4xl font-medium tracking-tight md:text-5xl">
        {exhibition.title}
      </h1>

      <ExhibitionCover exhibition={exhibition} />

      {exhibition.startText && (
        <section aria-label="Introduction">
          <RichTextViewer content={exhibition.startText} variant="reading" />
        </section>
      )}

      {exhibition.items.map(item => (
        <ExhibitionItemSection key={item.id} item={item} />
      ))}

      {exhibition.endText && (
        <section aria-label="Conclusion">
          <RichTextViewer content={exhibition.endText} variant="reading" />
        </section>
      )}

      {exhibition.bibliography && (
        <section aria-label="Bibliographie" className="space-y-2">
          <h2 className="font-serif text-2xl">Bibliographie</h2>
          <RichTextViewer content={exhibition.bibliography} variant="notes" />
        </section>
      )}
    </article>
  );
}
