import type { ArtworkStatus } from '../../src/schemas/enums';
import { seedPlaces } from './places';
import { seedArtists } from './artists';
import { seedTerms } from './terms';

const LAMB_IMAGE_ID = 'seed-image-lamb';

/** The Agneau mystique's detail, in fractions of its image: the lamb on the altar. */
export const seedLambDetail = { x: 0.455, y: 0.68, w: 0.09, h: 0.1 };

// All written by the admin account
export const seedNotices = {
  icarus: {
    id: 'seed-artwork-icarus',
    title: 'Paysage avec la chute d’Icare',
    creationYear: 'vers 1560',
    medium: 'Huile sur toile',
    dimensions: '73,5 × 112 cm',
    status: 'PUBLISHED',
    publishedAt: new Date('2026-01-15'),
    placeId: seedPlaces.fineArts.id,
    artistId: seedArtists.bruegel.id,
    notice:
      '<p>Au premier plan, un laboureur poursuit son travail. Icare, lui, disparaît presque dans un coin de la mer.</p>',
  },
  census: {
    id: 'seed-artwork-census',
    title: 'Le Dénombrement de Bethléem',
    creationYear: '1566',
    medium: 'Huile sur panneau',
    dimensions: '115,5 × 164,5 cm',
    status: 'PUBLISHED',
    publishedAt: new Date('2026-01-20'),
    placeId: seedPlaces.fineArts.id,
    artistId: seedArtists.bruegel.id,
    notice:
      '<p>Sous la neige, un village flamand se presse devant l’auberge où l’on se fait recenser ; Marie et Joseph passent presque inaperçus.</p>',
  },
  lamb: {
    id: 'seed-artwork-lamb',
    title: 'L’Adoration de l’Agneau mystique',
    creationYear: '1432',
    medium: 'Huile sur panneau',
    dimensions: '350 × 461 cm',
    status: 'PUBLISHED',
    publishedAt: new Date('2026-02-01'),
    placeId: seedPlaces.saintBavo.id,
    artistId: seedArtists.vanEyck.id,
    notice:
      `<p>Le <span data-term-id="${seedTerms.polyptyque.id}">polyptyque</span> ouvert présente ` +
      `<span data-detail-image="${LAMB_IMAGE_ID}" data-detail-region="${Object.values(seedLambDetail).join()}">l’Agneau sur un autel</span>, ` +
      'entouré de groupes de fidèles.</p>',
  },
  empire: {
    id: 'seed-artwork-empire',
    title: 'L’Empire des lumières',
    creationYear: '1954',
    medium: 'Huile sur toile',
    dimensions: '146 × 114 cm',
    status: 'DRAFT',
    publishedAt: null,
    placeId: seedPlaces.magritte.id,
    artistId: seedArtists.magritte.id,
    notice: '<p>Brouillon : une rue nocturne sous un ciel de plein jour.</p>',
  },
} satisfies Record<string, { status: ArtworkStatus; [field: string]: unknown }>;

// The image a seed notice's detail points to: the Agneau mystique has one, the others none
export const seedImages = {
  lamb: {
    id: LAMB_IMAGE_ID,
    artworkId: seedNotices.lamb.id,
    url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/Lamgods_open.jpg/1920px-Lamgods_open.jpg',
    alt: 'Le retable de Gand ouvert',
    width: 1920,
    height: 1404,
    source: 'Wikimedia Commons, domaine public',
  },
};
