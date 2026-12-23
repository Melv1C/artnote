import { createFileRoute } from '@tanstack/react-router';

import { NotFound } from '@/components/layout/not-found';
import { noticeDescription } from '@/features/artworks/lib/notice-description';
import { fetchPublishedExhibition } from '@/features/exhibitions/actions/exhibition-queries';
import { ExhibitionViews } from '@/features/exhibitions/components/exhibition-views';
import { exhibitionCover } from '@/features/exhibitions/lib/exhibition-cover';
import { ogImageMeta, pageMeta, siteUrlOf } from '@/lib/seo';
import { DEFAULT_OG_IMAGE, pageTitle } from '@/lib/site';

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

  return <ExhibitionViews key={exhibition.id} exhibition={exhibition} />;
}
