import { foldText } from './fold-text';

/** Words a search counts: separated by spaces, the first 5 only. */
export function searchWords(text: string | undefined): string[] {
  return (text ?? '').split(' ').filter(Boolean).slice(0, 5);
}

/** Whether each word of `search` (`searchWords`) is in one of `fields`, folded as the server search folds them. */
export function matchesWords(fields: (string | null)[], search: string): boolean {
  const text = fields.map(field => foldText(field ?? '')).join('\n');
  return searchWords(search).every(word => text.includes(foldText(word)));
}
