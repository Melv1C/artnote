const MAX_LENGTH = 160;
const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ' };

/**
 * A notice's text for search results and link previews: its paragraphs and lists without markup,
 * cut at the last whole word that fits in 160 characters. Headings, footnote numbers and the
 * footnotes, which the editor puts last, are left out. `null` when no text is left.
 */
export function noticeDescription(html: string | null) {
  const text = (html ?? '')
    .replace(/<ol class="footnotes"[\s\S]*$/, '')
    .replace(/<h[1-6][\s\S]*?<\/h[1-6]>|<sup id="fnref:[\s\S]*?<\/sup>/g, '')
    .replace(/<\/(?:p|li)>|<br\s*\/?>/g, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(
      /&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi,
      (entity: string, dec?: string, hex?: string, name?: string) => {
        if (dec !== undefined) return String.fromCodePoint(Number(dec));

        if (hex !== undefined) return String.fromCodePoint(parseInt(hex, 16));

        return ENTITIES[name ?? ''] ?? entity;
      },
    )
    .replace(/\s+/g, ' ')
    .trim();

  if (text.length <= MAX_LENGTH) return text || null;

  const cut = text.slice(0, MAX_LENGTH);

  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

/** A notice's summary for link previews and the feed: its text, else an invitation to read it. */
export function noticeSummary(title: string, html: string | null, artists: string) {
  return (
    noticeDescription(html) ?? `Découvrez la notice "${title}"${artists ? ` de ${artists}` : ''}.`
  );
}
