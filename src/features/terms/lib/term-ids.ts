const TERM_MARK = /<span\b[^>]*?\sdata-term-id="([^"]+)"/g;

/** The ids of the terms marked in a notice's HTML (`<span data-term-id="…">`), each once. */
export function termIdsIn(html: string | null): string[] {
  return [...new Set(Array.from(html?.matchAll(TERM_MARK) ?? [], match => match[1]))];
}
