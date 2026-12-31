import '@tanstack/react-start/server-only';
import { readerNoticeMarks } from '@/components/notice-text/notice-marks';
import { renderRichText } from '@/lib/text/render-rich-text';
import type { Exhibition } from '@/schemas/exhibition/exhibition';

/** An exhibition with its texts rendered for its page. */
export const readerExhibition = (exhibition: Exhibition) => ({
  ...exhibition,
  startText: renderRichText(exhibition.startText),
  endText: renderRichText(exhibition.endText),
  bibliography: renderRichText(exhibition.bibliography),
  items: exhibition.items.map(item => ({
    ...item,
    text: renderRichText(
      item.text,
      readerNoticeMarks(new Set(), new Set(item.image ? [item.image.id] : [])),
    ),
    legend: renderRichText(item.legend),
    source: renderRichText(item.source),
  })),
});

export type ReaderExhibition = ReturnType<typeof readerExhibition>;
