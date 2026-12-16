import { formatCount } from './format';

/** Whether French puts a noun or a verb in the plural for `count`: from 2 on (0 and 1 are singular). */
export const isPlural = (count: number) => count >= 2;

/** "1 notice", "3 notices": `count` and the noun. */
export function plural(count: number, singular: string, pluralForm = `${singular}s`) {
  return `${formatCount(count)} ${isPlural(count) ? pluralForm : singular}`;
}

const DURATION_UNITS = [
  { ms: 7 * 24 * 60 * 60 * 1000, name: 'semaine' },
  { ms: 60 * 60 * 1000, name: 'heure' },
  { ms: 60 * 1000, name: 'minute' },
  { ms: 1000, name: 'seconde' },
];

/** "30 secondes", "2 minutes", "24 heures": a duration in the largest unit that counts it whole. */
export function formatDuration(ms: number) {
  const unit = DURATION_UNITS.find(({ ms: size }) => ms >= size && ms % size === 0);

  return unit ? plural(ms / unit.ms, unit.name) : plural(ms / 1000, 'seconde');
}
