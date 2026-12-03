/** The French error a term gets when another term has its label. */
export const DUPLICATE_TERM_LABEL = 'Un terme porte déjà ce libellé.';

const comparable = (label: string) =>
  label
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** Whether two term labels are the same, ignoring case and accents ("Empâtement", "empatement"). */
export const sameTermLabel = (a: string, b: string) => comparable(a) === comparable(b);
