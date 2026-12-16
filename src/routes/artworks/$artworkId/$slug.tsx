import { createFileRoute, redirect } from '@tanstack/react-router';

import { NotFound } from '@/components/layout/not-found';
import { useNoticeReading } from '@/features/analytics/hooks/use-notice-reading';
import { fetchPublishedArtwork } from '@/features/artworks/actions/artwork-queries';
import { ArtworkDetail } from '@/features/artworks/components/artwork-detail';
import { useRecordNoticeView } from '@/features/artworks/hooks/use-record-notice-view';
import { artistNames, mainImage } from '@/features/artworks/lib/artwork-display';
import { noticeSummary } from '@/features/artworks/lib/notice-description';
import { noticeParams, noticePath } from '@/features/artworks/lib/notice-slug';
import { visualArtworkJsonLd } from '@/features/artworks/lib/structured-data';
import { useMarkNoticeOpened } from '@/features/new-notices/hooks/use-new-notices';
import { SaveNoticeButton } from '@/features/saved-notices/components/save-notice-button';
import { ogImageMeta, pageMeta } from '@/lib/seo';
import { DEFAULT_OG_IMAGE, pageTitle } from '@/lib/site';

export const Route = createFileRoute('/artworks/$artworkId/$slug')({
  loader: async ({ params }) => {
    const artwork = await fetchPublishedArtwork({ data: params.artworkId });

    const current = noticeParams(artwork);

    if (params.slug !== current.slug) {
      throw redirect({ to: '/artworks/$artworkId/$slug', params: current, statusCode: 301 });
    }

    return artwork;
  },
  head: ({ loaderData: artwork, matches }) => {
    if (!artwork) {
      return { meta: [{ title: pageTitle('Œuvre non trouvée') }] };
    }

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
      scripts: [
        { type: 'application/ld+json', children: visualArtworkJsonLd(artwork, url.toString()) },
      ],
    };
  },
  component: ArtworkPage,
  notFoundComponent: NotFound,
});

function ArtworkPage() {
  const artwork = Route.useLoaderData();

  useNoticeReading(artwork.id, artwork.title);

  useRecordNoticeView(artwork.id);

  useMarkNoticeOpened(artwork);

  return (
    <ArtworkDetail artwork={artwork} saveButton={<SaveNoticeButton artworkId={artwork.id} />} />
  );
}
