import '@tanstack/react-start/server-only';
import { readerNoticeMarks } from '@/components/notice-text/notice-marks';
import { renderRichText } from '@/lib/text/render-rich-text';
import type { PublicArtworkDetail } from '@/schemas/artwork/artwork';

/** A notice with its texts rendered for its page. */
export function readerArtwork(artwork: PublicArtworkDetail) {
  const termIds = new Set(artwork.terms.map(({ id }) => id));
  const imageIds = new Set(artwork.images.map(({ imageId }) => imageId));

  return {
    ...artwork,
    notice: renderRichText(artwork.notice, readerNoticeMarks(termIds, imageIds)),
    sources: renderRichText(artwork.sources),
    images: artwork.images.map(image => ({
      ...image,
      legend: renderRichText(image.legend),
      source: renderRichText(image.source),
    })),
  };
}

export type ReaderArtwork = ReturnType<typeof readerArtwork>;
