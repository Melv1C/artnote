import { createFileRoute } from '@tanstack/react-router';

import { SavedNoticesPage } from '@/features/saved-notices/components/saved-notices-page';
import { pageMeta } from '@/lib/seo';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/notices-enregistrees')({
  head: () => ({
    meta: pageMeta(pageTitle('Notices enregistrées'), 'Les notices que vous avez enregistrées.'),
  }),
  component: SavedNoticesPage,
});
