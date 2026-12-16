import { describe, expect, it } from 'vite-plus/test';

import { dashboardTrail } from './trail';

const labels = (path: string) => dashboardTrail(path).map(step => step.label);

describe(dashboardTrail, () => {
  it('starts at the dashboard home', () => {
    expect(labels('/dashboard')).toStrictEqual(['Tableau de bord']);
    expect(labels('/dashboard/')).toStrictEqual(['Tableau de bord']);
  });

  it('names the section and the page, not the ids', () => {
    expect(labels('/dashboard/artworks')).toStrictEqual(['Tableau de bord', 'Mes notices']);

    expect(labels('/dashboard/artworks/create')).toStrictEqual([
      'Tableau de bord',
      'Mes notices',
      'Nouveau',
    ]);

    expect(labels('/dashboard/artworks/abc123/edit')).toStrictEqual([
      'Tableau de bord',
      'Mes notices',
      'Modifier',
    ]);

    expect(labels('/dashboard/artists/abc123')).toStrictEqual([
      'Tableau de bord',
      'Artistes',
      'Modifier',
    ]);
  });

  it('links each step to its page', () => {
    expect(dashboardTrail('/dashboard/places/create').map(step => step.href)).toStrictEqual([
      '/dashboard',
      '/dashboard/places',
      '/dashboard/places/create',
    ]);
  });
});
