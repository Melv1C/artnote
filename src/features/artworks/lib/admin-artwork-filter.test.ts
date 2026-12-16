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

const filteredTitles = (
  changes: Partial<typeof DEFAULT_ADMIN_ARTWORK_FILTER>,
  list: Parameters<typeof filterAdminArtworks>[0] = artworks,
) => titles(filterAdminArtworks(list, filter(changes)));

describe(filterAdminArtworks, () => {
  it('hides archived notices by default, most recently updated first', () => {
    expect(titles(filterAdminArtworks(artworks, DEFAULT_ADMIN_ARTWORK_FILTER))).toStrictEqual([
      'La Mort de Marat',
      "L'Intrigue",
    ]);
  });

  it('shows one status under its tab', () => {
    expect(filteredTitles({ view: 'ARCHIVED' })).toStrictEqual(['Vieux tableau']);
  });

  it('searches title, medium and year case-insensitively', () => {
    expect(filteredTitles({ search: 'HUILE' })).toStrictEqual(["L'Intrigue"]);
  });

  it('ignores accents both ways', () => {
    const accented = [artwork('Le Dénombrement de Bethléem'), artwork('Eglise de village')];

    const search = (text: string) =>
      titles(filterAdminArtworks(accented, filter({ search: text })));

    expect(search('denombrement')).toStrictEqual(['Le Dénombrement de Bethléem']);
    expect(search('ÉGLISE')).toStrictEqual(['Eglise de village']);
  });

  it('matches each search word on its own', () => {
    expect(filteredTitles({ search: 'toile intrigue' })).toStrictEqual(["L'Intrigue"]);
  });

  it('filters by creation date, inclusive of the whole end day', () => {
    const dated = [
      artwork('La veille', { createdAt: new Date(2026, 0, 9, 23, 30) }),
      artwork('Le jour même', { createdAt: new Date(2026, 0, 10, 23, 30) }),
      artwork('Le lendemain', { createdAt: new Date(2026, 0, 11, 0, 30) }),
    ];

    expect(
      filteredTitles({ createdAfter: '2026-01-10', createdBefore: '2026-01-10' }, dated),
    ).toStrictEqual(['Le jour même']);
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

    expect(filteredTitles({ sortBy: 'viewCount' }, viewed)[0]).toBe('Ancienne, très lue');

    expect(filteredTitles({ sortBy: 'title', sortOrder: 'asc' })).toStrictEqual([
      "L'Intrigue",
      'La Mort de Marat',
    ]);
  });
});

describe(countActiveFilters, () => {
  it('counts the sort and dates that differ from the defaults, not the tab or the search', () => {
    expect(countActiveFilters(filter({ view: 'ARCHIVED', search: 'x' }))).toBe(0);
    expect(countActiveFilters(filter({ sortBy: 'title', createdAfter: '2026-01-01' }))).toBe(2);
  });
});
