/**
 * PROTOTYPE, throwaway: what the notices point at in their paintings, placed by hand. `x` and `y`
 * are the centre and `w` the width, in fractions of the image; `at` is the passage about it.
 * For real, writers mark these with the painting details the editor already has.
 */
export interface Detail {
  x: number;
  y: number;
  w: number;
  at: string;
  label: string;
}

const d = (x: number, y: number, w: number, at: string, label: string): Detail => ({ x, y, w, at, label });

/** By the first characters of the notice's id. */
const DETAILS: Record<string, Detail[]> = {
  cmfi4s6ii: [
    d(0.6, 0.6, 0.24, 'retient son fils Cupidon', 'Un fils retenu par le bras'),
    d(0.5, 0.765, 0.18, 'écrase le pied', 'Un pied écrasé'),
    d(0.275, 0.675, 0.15, 'Celui de gauche', 'Un mari qui épie'),
    d(0.775, 0.675, 0.15, 'Celui de droite', 'Deux amants dans le bronze'),
  ],
  cmfml6psa: [
    d(0.31, 0.81, 0.2, 'papillons', 'Un papillon de nuit'),
    d(0.6, 0.78, 0.28, 'prunes', 'Quatre prunes'),
    d(0.38, 0.1, 0.27, 'tulipes', 'Une tulipe panachée'),
    d(0.47, 0.57, 0.16, 'grand réalisme', 'Un papillon blanc'),
  ],
  cmfmo8wai: [
    d(0.15, 0.3, 0.3, 'incendie', 'Une ville qui brûle'),
    d(0.64, 0.47, 0.2, 'coupe de vin', 'Une coupe de vin'),
    d(0.78, 0.62, 0.2, 'plateau de fruits', 'Des fruits tendus'),
  ],
  cmgj3vytc: [
    d(0.05, 0.47, 0.16, 'un crâne', 'Un crâne dans l’ombre'),
    d(0.24, 0.15, 0.2, 'regard vers le ciel', 'Un regard vers le ciel'),
    d(0.09, 0.59, 0.19, 'passage d’un livre', 'Un doigt sur un passage'),
    d(0.24, 0.36, 0.2, 'sur son cœur', 'Une main sur le cœur'),
  ],
  cmgq9ylqf: [
    d(0.18, 0.44, 0.28, 'de dos', 'Un peintre de dos'),
    d(0.59, 0.46, 0.2, 'modèle féminin', 'Un regard absent'),
    d(0.45, 0.25, 0.15, 'la sculpture', 'Une Vénus de plâtre'),
    d(0.4, 0.66, 0.2, 'matériel du peintre', 'La boîte de couleurs'),
  ],
  cmhnav1mm: [
    d(0.74, 0.35, 0.2, 'un turban', 'Un homme au turban'),
    d(0.9, 0.42, 0.17, 'silhouette sombre', 'Une silhouette, en face'),
    d(0.1, 0.65, 0.24, 'se promènent', 'Des promeneurs'),
  ],
  cmiyg9w5o: [
    d(0.78, 0.38, 0.17, 'visages noircis', 'Un visage noir de charbon'),
    d(0.6, 0.5, 0.2, 'boire un verre', 'Un verre après le travail'),
    d(0.1, 0.33, 0.2, 'les corons', 'Les corons, dehors'),
    d(0.87, 0.35, 0.24, 'la cheminée', 'La cheminée de l’estaminet'),
  ],
  cmkb5yh8t: [
    d(0.14, 0.52, 0.3, 'pose sa joue', 'Une joue contre une main'),
    d(0.53, 0.35, 0.26, 'soutenu par la Vierge', 'Le regard d’une mère'),
    d(0.15, 0.07, 0.24, 'coins supérieurs', 'Des armoiries cachées'),
  ],
  cmkb8nzb7: [
    d(0.54, 0.64, 0.16, 'Adam et Eve', 'Deux silhouettes au loin'),
    d(0.27, 0.27, 0.22, 'perroquets', 'Des perroquets en Flandre'),
    d(0.9, 0.52, 0.2, 'les dromadaires', 'Des bêtes venues de loin'),
    d(0.33, 0.93, 0.22, 'des canards', 'Toujours deux par deux'),
  ],
  cmojug28n: [
    d(0.55, 0.62, 0.3, 'Toison d’or', 'Un collier d’or'),
    d(0.49, 0.7, 0.2, 'parchemin en rouleau', 'Un parchemin ajouté après coup'),
    d(0.53, 0.43, 0.26, 'le regard tourné', 'Un regard qui se détourne'),
    d(0.48, 0.86, 0.72, 'l’inscription dans la partie inférieure', 'Des lettres sous le cadre'),
  ],
  cmotufxw7: [
    d(0.19, 0.28, 0.16, 'l’agneau', 'Un agneau dans les bras'),
    d(0.52, 0.15, 0.22, 'auréole lumineuse', 'Un visage de lumière'),
    d(0.95, 0.14, 0.12, 'la tour', 'Une tour'),
    d(0.6, 0.68, 0.2, 'frappés de stupeur', 'Un disciple qui se cache'),
  ],
};

export const detailsOf = (id: string) => DETAILS[id.slice(0, 9)] ?? [];
