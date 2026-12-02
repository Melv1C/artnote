import { SavedNoticesPage } from '@/features/saved-notices/components/saved-notices-page';
import { pageMeta, pageTitle } from '@/lib/seo';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/notices-enregistrees')({
  head: () => ({
    meta: pageMeta(pageTitle('Notices enregistrées'), 'Les notices que vous avez enregistrées.'),
  }),
  component: SavedNoticesPage,
});
