/** The attribute that links words of a notice to a glossary term: `<span data-term-id="…">`. */
export const TERM_ID_ATTRIBUTE = 'data-term-id';

const TERM_MARK = new RegExp(`<span\\b[^>]*?\\s${TERM_ID_ATTRIBUTE}="([^"]+)"`, 'g');

/** The ids of the terms marked in a notice's HTML, each once. */
export function termIdsIn(html: string | null): string[] {
  return [...new Set(Array.from(html?.matchAll(TERM_MARK) ?? [], match => match[1]))];
}
