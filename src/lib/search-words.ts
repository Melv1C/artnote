/** Words a search counts: separated by spaces, the first 5 only. */
export function searchWords(text: string | undefined): string[] {
  return (text ?? '').split(' ').filter(Boolean).slice(0, 5);
}
