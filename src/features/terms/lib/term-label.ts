import { foldText } from '@/lib/text/fold';

/** The French error a term gets when another term has its label. */
export const DUPLICATE_TERM_LABEL = 'Un terme porte déjà ce libellé.';

/** Whether two term labels are the same, ignoring case and accents ("Empâtement", "empatement"). */
export const sameTermLabel = (a: string, b: string) => foldText(a) === foldText(b);
