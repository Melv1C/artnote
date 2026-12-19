import { textExcerpt } from '@/lib/text/text-excerpt';

/** A notice's text for search results and link previews: the start of its text, without headings. */
export const noticeDescription = (html: string | null) =>
  textExcerpt(html?.replaceAll(/<h[1-6][\s\S]*?<\/h[1-6]>/gu, '') ?? null);

/** A notice's summary for link previews and the feed: its text, else an invitation to read it. */
export function noticeSummary(title: string, html: string | null, artists: string) {
  return (
    noticeDescription(html) ?? `Découvrez la notice "${title}"${artists ? ` de ${artists}` : ''}.`
  );
}
