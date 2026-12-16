const MAX_LENGTH = 160;
const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ' };

function decodeEntity(entity: string) {
  const body = entity.slice(1, -1);

  if (/^#x/iu.test(body)) {
    return String.fromCodePoint(Number.parseInt(body.slice(2), 16));
  }

  if (body.startsWith('#')) {
    return String.fromCodePoint(Number(body.slice(1)));
  }

  return ENTITIES[body] ?? entity;
}

/**
 * A notice's text for search results and link previews: its paragraphs and lists without markup,
 * cut at the last whole word that fits in 160 characters. Headings, footnote numbers and the
 * footnotes, which the editor puts last, are left out. `null` when no text is left.
 */
export function noticeDescription(html: string | null) {
  const text = (html ?? '')
    .replace(/<ol class="footnotes"[\s\S]*$/u, '')
    .replaceAll(/<h[1-6][\s\S]*?<\/h[1-6]>|<sup id="fnref:[\s\S]*?<\/sup>/gu, '')
    .replaceAll(/<\/(?:p|li)>|<br\s*\/?>/gu, ' ')
    .replaceAll(/<[^>]*>/gu, '')
    .replaceAll(/&(?:#\d+|#x[\da-f]+|\w+);/giu, decodeEntity)
    .replaceAll(/\s+/gu, ' ')
    .trim();

  if (text.length <= MAX_LENGTH) {
    return text || null;
  }

  const cut = text.slice(0, MAX_LENGTH);

  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

/** A notice's summary for link previews and the feed: its text, else an invitation to read it. */
export function noticeSummary(title: string, html: string | null, artists: string) {
  return (
    noticeDescription(html) ?? `Découvrez la notice "${title}"${artists ? ` de ${artists}` : ''}.`
  );
}
