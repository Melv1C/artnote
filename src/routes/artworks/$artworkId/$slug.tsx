import { createFileRoute, redirect } from '@tanstack/react-router';

import { NotFound } from '@/components/layout/not-found';
import { useNoticeReading } from '@/features/analytics/hooks/use-notice-reading';
import { fetchPublishedArtwork } from '@/features/artworks/actions/artwork-queries';
import { fetchNoticeNeighbours } from '@/features/artworks/actions/notice-neighbour-queries';
import { ArtworkDetail } from '@/features/artworks/components/artwork-detail';
import { NoticeNeighboursNav } from '@/features/artworks/components/notice-neighbours';
import { useRecordNoticeView } from '@/features/artworks/hooks/use-record-notice-view';
import { artistNames, mainImage } from '@/features/artworks/lib/artwork-display';
import { NoticeSearchSchema, toNeighboursInput } from '@/features/artworks/lib/neighbours';
import { noticeSummary } from '@/features/artworks/lib/notice-description';
import { noticeParams, noticePath } from '@/features/artworks/lib/notice-slug';
import { visualArtworkJsonLd } from '@/features/artworks/lib/structured-data';
import { useMarkNoticeOpened } from '@/features/new-notices/hooks/use-new-notices';
import { SaveNoticeButton } from '@/features/saved-notices/components/save-notice-button';
import { ogImageMeta, pageMeta } from '@/lib/seo';
import { DEFAULT_OG_IMAGE, pageTitle } from '@/lib/site';

export const Route = createFileRoute('/artworks/$artworkId/$slug')({
  validateSearch: NoticeSearchSchema,
  loaderDeps: ({ search: { item, search, place, sort, order } }) => ({
    item,
    search,
    place,
    sort,
    order,
  }),
  loader: async ({ params, deps }) => {
    const [artwork, neighbours] = await Promise.all([
      fetchPublishedArtwork({ data: params.artworkId }),
      fetchNoticeNeighbours({ data: toNeighboursInput(params.artworkId, deps) }),
    ]);

    const current = noticeParams(artwork);

    if (params.slug !== current.slug) {
      throw redirect({ to: '/artworks/$artworkId/$slug', params: current, statusCode: 301 });
    }

    return { artwork, neighbours };
  },
  head: ({ loaderData, matches }) => {
    if (!loaderData) {
      return { meta: [{ title: pageTitle('Œuvre non trouvée') }] };
    }

    const { artwork } = loaderData;

    const root: unknown = matches[0]?.loaderData;

    const siteUrl =
      typeof root === 'object' &&
      root !== null &&
      'siteUrl' in root &&
      typeof root.siteUrl === 'string'
        ? root.siteUrl
        : '';

    const artists = artistNames(artwork.artists);
    const url = new URL(noticePath(artwork), siteUrl);
    const image = mainImage(artwork.images)?.image;

    return {
      meta: [
        ...pageMeta(
          pageTitle(artwork.title),
          noticeSummary(artwork.title, artwork.notice, artists),
        ),
        { property: 'og:url', content: url.toString() },
        ...ogImageMeta(siteUrl, [
          image
            ? {
                url: image.url,
                width: image.width ?? undefined,
                height: image.height ?? undefined,
                alt: artwork.title,
              }
            : DEFAULT_OG_IMAGE,
        ]),
      ],
      links: [{ rel: 'canonical', href: url.toString() }],
      scripts: [
        { type: 'application/ld+json', children: visualArtworkJsonLd(artwork, url.toString()) },
      ],
    };
  },
  component: ArtworkPage,
  notFoundComponent: NotFound,
});

function ArtworkPage() {
  const { artwork, neighbours } = Route.useLoaderData();
  const from = Route.useLoaderDeps();
  const { exhibitionId } = neighbours;

  useNoticeReading(artwork.id, artwork.title);

  useRecordNoticeView(artwork.id);

  useMarkNoticeOpened(artwork);

  return (
    <ArtworkDetail
      key={artwork.id}
      artwork={artwork}
      saveButton={<SaveNoticeButton artworkId={artwork.id} />}
      exhibitionItem={exhibitionId && from.item ? { exhibitionId, item: from.item } : undefined}
      neighbours={<NoticeNeighboursNav neighbours={neighbours} search={from} />}
    />
  );
}
