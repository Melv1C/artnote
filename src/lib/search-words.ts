/** Words a search counts: separated by spaces, the first 5 only. */
export function searchWords(text: string | undefined): string[] {
  return (text ?? '').split(' ').filter(Boolean).slice(0, 5);
}

/** `text` in lower case, without accents and with one apostrophe, as Postgres `unaccent` folds it. */
const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[’‘ʼ]/g, "'")
    .replace(/œ/gi, 'oe')
    .replace(/æ/gi, 'ae')
    .toLowerCase();

/** Whether each word of `search` (`searchWords`) is in one of `fields`, folded as the server search folds them. */
export function matchesWords(fields: (string | null)[], search: string): boolean {
  const text = fields.map(field => fold(field ?? '')).join('\n');
  return searchWords(search).every(word => text.includes(fold(word)));
}
