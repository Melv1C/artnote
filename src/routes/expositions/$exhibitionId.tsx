import { createFileRoute } from '@tanstack/react-router';

import { NotFound } from '@/components/layout/not-found';
import { RichTextViewer } from '@/components/ui/rich-text-editor';
import { noticeDescription } from '@/features/artworks/lib/notice-description';
import { fetchPublishedExhibition } from '@/features/exhibitions/actions/exhibition-queries';
import { ExhibitionCover } from '@/features/exhibitions/components/exhibition-cover';
import { ExhibitionItemSection } from '@/features/exhibitions/components/exhibition-item';
import { exhibitionCover } from '@/features/exhibitions/lib/exhibition-cover';
import { ogImageMeta, pageMeta, siteUrlOf } from '@/lib/seo';
import { DEFAULT_OG_IMAGE, pageTitle } from '@/lib/site';
import { END, ExpositionViews, INTRO } from '@/prototype/k-exposition';
import { useVariant } from '@/prototype/variants';

export const Route = createFileRoute('/expositions/$exhibitionId')({
  loader: async ({ params }) => fetchPublishedExhibition({ data: params.exhibitionId }),
  head: ({ loaderData, matches }) => {
    if (!loaderData) {
      return { meta: [{ title: pageTitle('Exposition') }] };
    }

    const { title, startText } = loaderData;
    const image = exhibitionCover(loaderData).at(0);

    return {
      meta: [
        ...pageMeta(
          pageTitle(title),
          noticeDescription(startText) ?? `Découvrez l’exposition « ${title} ».`,
        ),
        ...ogImageMeta(siteUrlOf(matches), [
          image
            ? {
                url: image.url,
                width: image.width ?? undefined,
                height: image.height ?? undefined,
                alt: title,
              }
            : DEFAULT_OG_IMAGE,
        ]),
      ],
    };
  },
  notFoundComponent: NotFound,
  component: ExhibitionPage,
});

function ExhibitionPage() {
  const exhibition = Route.useLoaderData();
  const variant = useVariant();

  const lecture = (
    <article className="page-width mx-auto max-w-3xl space-y-10 pt-6 pb-10 md:pt-12">
      <h1 className="font-serif text-4xl font-medium tracking-tight md:text-5xl">
        {exhibition.title}
      </h1>

      <ExhibitionCover exhibition={exhibition} />

      {exhibition.startText && (
        <section id={INTRO} aria-label="Introduction">
          <RichTextViewer content={exhibition.startText} variant="reading" />
        </section>
      )}

      {exhibition.items.map(item => (
        <ExhibitionItemSection key={item.id} item={item} />
      ))}

      {exhibition.endText && (
        <section id={END} aria-label="Conclusion">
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

  return variant === 'k' ? (
    <ExpositionViews exhibition={exhibition} lecture={lecture} />
  ) : (
    lecture
  );
}
