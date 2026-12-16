import { describe, expect, it } from 'vite-plus/test';

import { visualArtworkJsonLd } from './structured-data';

const notice = {
  title: 'Paysage avec la chute d’Icare',
  creationYear: 'vers 1560',
  medium: 'Huile sur toile',
  dimensions: '73,5 × 112 cm',
  artists: [{ artist: { firstName: 'Pieter', lastName: 'Bruegel l’Ancien' } }],
  images: [
    { isMain: false, image: { url: 'https://files.example/other.jpg' } },
    { isMain: true, image: { url: 'https://files.example/icare.jpg' } },
  ],
  place: {
    name: 'Musées royaux des Beaux-Arts de Belgique',
    address: 'Rue de la Régence 3',
    city: 'Bruxelles',
    country: 'Belgique',
    latitude: 50.8417,
    longitude: 4.3579,
  },
};

describe(visualArtworkJsonLd, () => {
  it('describes the painting of a notice as a schema.org VisualArtwork', () => {
    expect(
      JSON.parse(visualArtworkJsonLd(notice, 'https://artnote.example/artworks/n1/icare')),
    ).toStrictEqual({
      '@context': 'https://schema.org',
      '@type': 'VisualArtwork',
      name: 'Paysage avec la chute d’Icare',
      url: 'https://artnote.example/artworks/n1/icare',
      creator: [{ '@type': 'Person', name: 'Pieter Bruegel l’Ancien' }],
      dateCreated: 'vers 1560',
      artMedium: 'Huile sur toile',
      size: '73,5 × 112 cm',
      image: 'https://files.example/icare.jpg',
      contentLocation: {
        '@type': 'Place',
        name: 'Musées royaux des Beaux-Arts de Belgique',
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Rue de la Régence 3',
          addressLocality: 'Bruxelles',
          addressCountry: 'Belgique',
        },
        geo: { '@type': 'GeoCoordinates', latitude: 50.8417, longitude: 4.3579 },
      },
    });
  });

  it('leaves out what the notice does not know', () => {
    const bare = {
      title: 'Sans titre',
      creationYear: null,
      medium: null,
      dimensions: null,
      artists: [],
      images: [],
      place: { ...notice.place, address: null, city: null, country: null },
    };

    expect(JSON.parse(visualArtworkJsonLd(bare, 'https://a.example/n'))).toStrictEqual({
      '@context': 'https://schema.org',
      '@type': 'VisualArtwork',
      name: 'Sans titre',
      url: 'https://a.example/n',
      contentLocation: {
        '@type': 'Place',
        name: 'Musées royaux des Beaux-Arts de Belgique',
        geo: { '@type': 'GeoCoordinates', latitude: 50.8417, longitude: 4.3579 },
      },
    });

    expect(
      JSON.parse(visualArtworkJsonLd({ ...bare, place: null }, 'https://a.example/n')),
    ).not.toHaveProperty('contentLocation');
  });

  it('cannot be closed by a title', () => {
    const title = '</script><script>alert(1)</script>';
    const json = visualArtworkJsonLd({ ...notice, title }, 'https://a.example/n');

    expect(json).not.toContain('</');
    expect(JSON.parse(json).name).toBe(title);
  });
});
