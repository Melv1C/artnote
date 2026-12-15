import { describe, expect, it } from 'vite-plus/test';
import {
  countActiveFilters,
  DEFAULT_ADMIN_ARTWORK_FILTER,
  filterAdminArtworks,
} from './admin-artwork-filter';

const artwork = (
  title: string,
  overrides: Partial<Parameters<typeof filterAdminArtworks>[0][0]> = {},
) => ({
  title,
  medium: null,
  creationYear: null,
  status: 'DRAFT' as const,
  createdAt: new Date('2026-01-10T10:00:00'),
  updatedAt: new Date('2026-01-10T10:00:00'),
  viewCount: 0,
  ...overrides,
});

const artworks = [
  artwork('La Mort de Marat', {
    status: 'PUBLISHED',
    updatedAt: new Date('2026-03-01'),
    viewCount: 9,
  }),
  artwork("L'Intrigue", { medium: 'Huile sur toile', updatedAt: new Date('2026-02-01') }),
  artwork('Vieux tableau', { status: 'ARCHIVED', createdAt: new Date('2025-05-05') }),
];

const titles = (list: { title: string }[]) => list.map(a => a.title);

const filter = (changes: Partial<typeof DEFAULT_ADMIN_ARTWORK_FILTER>) => ({
  ...DEFAULT_ADMIN_ARTWORK_FILTER,
  ...changes,
});

describe('filterAdminArtworks', () => {
  it('hides archived notices by default, most recently updated first', () => {
    expect(titles(filterAdminArtworks(artworks, DEFAULT_ADMIN_ARTWORK_FILTER))).toEqual([
      'La Mort de Marat',
      "L'Intrigue",
    ]);
  });

  it('shows one status under its tab', () => {
    expect(titles(filterAdminArtworks(artworks, filter({ view: 'ARCHIVED' })))).toEqual([
      'Vieux tableau',
    ]);
  });

  it('searches title, medium and year case-insensitively', () => {
    expect(titles(filterAdminArtworks(artworks, filter({ search: 'HUILE' })))).toEqual([
      "L'Intrigue",
    ]);
  });

  it('ignores accents both ways', () => {
    const accented = [artwork('Le Dénombrement de Bethléem'), artwork('Eglise de village')];

    const search = (text: string) =>
      titles(filterAdminArtworks(accented, filter({ search: text })));

    expect(search('denombrement')).toEqual(['Le Dénombrement de Bethléem']);
    expect(search('ÉGLISE')).toEqual(['Eglise de village']);
  });

  it('matches each search word on its own', () => {
    expect(titles(filterAdminArtworks(artworks, filter({ search: 'toile intrigue' })))).toEqual([
      "L'Intrigue",
    ]);
  });

  it('filters by creation date, inclusive of the whole end day', () => {
    const dated = [
      artwork('La veille', { createdAt: new Date(2026, 0, 9, 23, 30) }),
      artwork('Le jour même', { createdAt: new Date(2026, 0, 10, 23, 30) }),
      artwork('Le lendemain', { createdAt: new Date(2026, 0, 11, 0, 30) }),
    ];

    expect(
      titles(
        filterAdminArtworks(
          dated,
          filter({ createdAfter: '2026-01-10', createdBefore: '2026-01-10' }),
        ),
      ),
    ).toEqual(['Le jour même']);
  });

  it('counts the whole start day in the writer’s time zone', () => {
    const justAfterMidnight = { ...artworks[0], createdAt: new Date(2026, 0, 10, 0, 30) };

    expect(
      filterAdminArtworks([justAfterMidnight], filter({ createdAfter: '2026-01-10' })),
    ).toHaveLength(1);
  });

  it('sorts by any column in either direction', () => {
    const viewed = [
      artwork('Récente, peu lue', { updatedAt: new Date('2026-03-01'), viewCount: 1 }),
      artwork('Ancienne, très lue', { updatedAt: new Date('2026-01-01'), viewCount: 50 }),
    ];

    expect(titles(filterAdminArtworks(viewed, filter({ sortBy: 'viewCount' })))[0]).toBe(
      'Ancienne, très lue',
    );

    expect(
      titles(filterAdminArtworks(artworks, filter({ sortBy: 'title', sortOrder: 'asc' }))),
    ).toEqual(["L'Intrigue", 'La Mort de Marat']);
  });
});

describe('countActiveFilters', () => {
  it('counts the sort and dates that differ from the defaults, not the tab or the search', () => {
    expect(countActiveFilters(filter({ view: 'ARCHIVED', search: 'x' }))).toBe(0);
    expect(countActiveFilters(filter({ sortBy: 'title', createdAfter: '2026-01-01' }))).toBe(2);
  });
});
