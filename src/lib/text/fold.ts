/**
 * `text` in lower case, without accents, with œ and æ spelled out and one apostrophe, as Postgres
 * `unaccent` reads it: what searches and duplicate checks compare (`Œuvre d’Ève` → `oeuvre d'eve`).
 */
export const foldText = (text: string) =>
  text
    .toLowerCase()
    .replaceAll('œ', 'oe')
    .replaceAll('æ', 'ae')
    .replaceAll(/[’‘ʼ]/gu, "'")
    .normalize('NFD')
    .replaceAll(/\p{M}/gu, '');
