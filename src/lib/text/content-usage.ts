import { plural } from './plural';

/** "1 notice et 2 œuvres d’exposition": what uses an artist or a place. */
export const contentUsage = (notices: number, exhibitionItems: number) =>
  [
    (notices > 0 || exhibitionItems === 0) && plural(notices, 'notice'),
    exhibitionItems > 0 && plural(exhibitionItems, 'œuvre d’exposition', 'œuvres d’exposition'),
  ]
    .filter(Boolean)
    .join(' et ');
