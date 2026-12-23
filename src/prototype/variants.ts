/**
 * PROTOTYPE, throwaway. Design directions for the whole reader app, on the existing routes,
 * switchable with `?variant=` (kept from page to page). Without it: the current design.
 *
 * Round 1: a to e. Only A stays on the stage; b to e were turned down and answer by URL only.
 * Round 2: f to j, drawn for a phone only. On a computer the stage shows them in phone frames.
 *
 * Round 3: k, the chosen direction: today's app, with the album (from g) for the notices and the
 * promenade (from f), in one room, for the expositions.
 *
 * Bespoke per variant: the shell, `/`, `/artworks` and the notice page. Every other page, the
 * dashboard included, takes the variant's colours and typefaces through the design tokens.
 */
import { useRouterState } from '@tanstack/react-router';

import { z } from '@/lib/zod';
import { searchParam } from '@/schemas/common';

const FONTS = 'https://fonts.googleapis.com/css2?display=swap&family=';

export const VARIANTS = {
  a: {
    name: 'Cimaise',
    idea: 'Le musée : les tableaux accrochés à leur vraie taille',
    fonts: `${FONTS}Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,300..700`,
  },
  b: {
    name: 'Visite',
    idea: 'Le compagnon : on part du musée où l’on est',
    fonts: `${FONTS}Overpass:ital,wght@0,400..900;1,400..700`,
  },
  c: {
    name: 'Frise',
    idea: 'Le temps : cinq siècles de peinture, chacun dans son pigment',
    fonts: `${FONTS}Archivo:ital,wdth,wght@0,62..125,300..900;1,62..125,300..900`,
  },
  d: {
    name: 'Édition',
    idea: 'Le livre savant : index toujours ouvert, notes dans la marge',
    fonts: `${FONTS}Spectral:ital,wght@0,400;0,500;0,600;1,400;1,500`,
  },
  e: {
    name: 'Plein cadre',
    idea: 'L’image d’abord : un tableau par écran, le texte par-dessus',
    fonts: `${FONTS}Hanken+Grotesk:wght@400..700`,
  },
  f: {
    name: 'Promenade',
    idea: 'On marche dans le musée, de salle en salle',
    fonts: `${FONTS}Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,300..700`,
  },
  g: {
    name: 'Cartes postales',
    idea: 'Une pile de cartes : on retourne le tableau pour lire son histoire',
    fonts: `${FONTS}Alegreya:ital,wght@0,400..700;1,400..700&family=Alegreya+Sans:wght@400;500;700`,
  },
  h: {
    name: 'Loupe',
    idea: 'Un détail intrigue, on recule, on comprend',
    fonts: `${FONTS}Albert+Sans:ital,wght@0,400..700;1,400..600`,
  },
  i: {
    name: 'Éphéméride',
    idea: 'Une œuvre par jour, sur un calendrier à effeuiller',
    fonts: `${FONTS}Besley:ital,wght@0,400..800;1,400..600`,
  },
  j: {
    name: 'Audioguide',
    idea: 'On écoute, et le tableau suit la voix',
    fonts: null,
  },
  k: {
    name: 'Promenade et album',
    idea: 'L’app d’aujourd’hui, avec l’album et la promenade',
    fonts: null,
  },
} as const;

/** The switcher's order. Undefined: the current design. */
export const ORDER = [undefined, 'k', 'a', 'f', 'g', 'h', 'i', 'j'] as const;

export type Variant = keyof typeof VARIANTS;

/** The variants with a shell and pages of their own: all but k. */
export type Redesign = Exclude<Variant, 'k'>;

export const VariantSearchSchema = z.object({
  variant: searchParam(z.enum(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k'])),
});

export const useVariant = () =>
  useRouterState({
    select: ({ location }) => VariantSearchSchema.safeParse(location.search).data?.variant,
  });

export const useRedesign = () => {
  const variant = useVariant();

  return variant === 'k' ? undefined : variant;
};
