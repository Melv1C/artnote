import { describe, expect, it } from 'vite-plus/test';

import { buildArtworkOrderBy, buildArtworkWhere, sortByFirstArtist } from './artwork-query';
import { ArtworkFiltersSchema, ArtworksSearchSchema, toArtworkFilters } from './artwork-search';

const filters = (input: Parameters<typeof ArtworkFiltersSchema.parse>[0]) =>
  ArtworkFiltersSchema.parse(input);

const artwork = (firstName: string, lastName: string) => ({
  artists: [{ artist: { firstName, lastName } }],
});

describe('public notice search', () => {
  it('keeps numeric URL params and turns them into string filters', () => {
    const search = ArtworksSearchSchema.parse({
      search: 1890,
      sort: 'year',
      order: 'sideways',
      page: 2,
    });

    expect(search).toStrictEqual({ search: 1890, sort: 'year', order: undefined, page: 2 });
    expect(toArtworkFilters(search)).toMatchObject({ search: '1890', sort: 'year', page: 2 });
  });

  it('drops an over-long URL value or a page below 1 instead of failing the page', () => {
    expect(ArtworksSearchSchema.parse({ search: 'x'.repeat(201) }).search).toBeUndefined();
    expect(ArtworksSearchSchema.parse({ page: 0 }).page).toBeUndefined();
    expect(ArtworksSearchSchema.parse({ page: 1e12 }).page).toBeUndefined();
  });

  it('only ever matches published notices', () => {
    const where = buildArtworkWhere(filters({ search: 'Ensor', place: 'Musée Magritte' }), [
      { artworks: ['a'], artists: [], places: [] },
    ]);

    expect(where).toMatchObject({ status: 'PUBLISHED', publishedAt: { not: null } });
  });

  it('matches a notice when each word is found in itself, one of its artists or its place', () => {
    const where = buildArtworkWhere(filters({ search: 'Bruegel Icare' }), [
      { artworks: [], artists: ['bruegel'], places: [] },
      { artworks: ['icarus'], artists: [], places: [] },
    ]);

    expect(where.AND).toStrictEqual([
      {
        OR: [
          { id: { in: [] } },
          { artists: { some: { artistId: { in: ['bruegel'] } } } },
          { placeId: { in: [] } },
        ],
      },
      {
        OR: [
          { id: { in: ['icarus'] } },
          { artists: { some: { artistId: { in: [] } } } },
          { placeId: { in: [] } },
        ],
      },
    ]);
  });

  it('narrows to one place by its whole name, not every place whose name contains it', () => {
    const where = buildArtworkWhere(filters({ place: 'Musée Magritte' }), []);

    expect(where.AND).toContainEqual({
      place: { name: { equals: 'Musée Magritte', mode: 'insensitive' } },
    });
  });

  it('orders by title by default and breaks ties by title, then id, so pages never overlap', () => {
    expect(buildArtworkOrderBy(filters({}))).toStrictEqual([{ title: 'asc' }, { id: 'asc' }]);

    expect(buildArtworkOrderBy(filters({ sort: 'year', order: 'desc' }))).toStrictEqual([
      { creationYear: 'desc' },
      { title: 'asc' },
      { id: 'asc' },
    ]);
  });

  it('sorts by first artist with French collation', () => {
    const sorted = sortByFirstArtist(
      [artwork('Rik', 'Wouters'), artwork('Émile', 'Claus'), artwork('James', 'Ensor')],
      'asc',
    );

    expect(sorted.map(a => a.artists[0]?.artist.lastName)).toStrictEqual([
      'Claus',
      'Ensor',
      'Wouters',
    ]);
  });

  it('sorts by first artist surname, not first name', () => {
    const sorted = sortByFirstArtist([artwork('Anne', 'Zeta'), artwork('Zoé', 'Adam')], 'asc');

    expect(sorted.map(a => a.artists[0]?.artist.firstName)).toStrictEqual(['Zoé', 'Anne']);
  });
});
