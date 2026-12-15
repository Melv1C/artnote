import { formatCount } from './format';

/** Whether French puts a noun or a verb in the plural for `count`: from 2 on (0 and 1 are singular). */
export const isPlural = (count: number) => count >= 2;

/** "1 notice", "3 notices": `count` and the noun. */
export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${formatCount(count)} ${isPlural(count) ? pluralForm : singular}`;
}
