import type { PlaceType } from '../../src/schemas/enums';

export const seedPlaces = {
  fineArts: {
    id: 'seed-place-fine-arts',
    name: 'Musées royaux des Beaux-Arts de Belgique',
    type: 'MUSEUM',
    city: 'Bruxelles',
    country: 'Belgique',
    website: 'https://fine-arts-museum.be',
    latitude: 50.8417,
    longitude: 4.3579,
  },
  saintBavo: {
    id: 'seed-place-saint-bavo',
    name: 'Cathédrale Saint-Bavon',
    type: 'CHURCH',
    city: 'Gand',
    country: 'Belgique',
    latitude: 51.0531,
    longitude: 3.7272,
  },
  // Its only notice is a draft: the public map leaves it out
  magritte: {
    id: 'seed-place-magritte',
    name: 'Musée Magritte Museum',
    type: 'MUSEUM',
    city: 'Bruxelles',
    country: 'Belgique',
    latitude: 50.8428,
    longitude: 4.3586,
  },
  groeninge: {
    id: 'seed-place-groeninge',
    name: 'Musée Groeninge',
    type: 'MUSEUM',
    city: 'Bruges',
    country: 'Belgique',
    latitude: 51.2049,
    longitude: 3.2248,
  },
} satisfies Record<string, { type: PlaceType; [field: string]: unknown }>;
