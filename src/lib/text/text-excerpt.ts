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
 * The start of a rich text without markup, cut at the last whole word that fits in 160 characters.
 * Footnote numbers and the footnotes, which the editor puts last, are left out. `null` when no
 * text is left.
 */
export function textExcerpt(html: string | null) {
  const text = (html ?? '')
    .replace(/<ol class="footnotes"[\s\S]*$/u, '')
    .replaceAll(/<sup id="fnref:[\s\S]*?<\/sup>/gu, '')
    .replaceAll(/<\/(?:p|li|h[1-6])>|<br\s*\/?>/gu, ' ')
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
