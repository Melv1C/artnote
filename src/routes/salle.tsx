import { createFileRoute } from '@tanstack/react-router';

import { UnauthorizedOrError } from '@/components/layout/unauthorized';
import { fetchHallNotices } from '@/features/exhibitions/actions/hall-queries';
import { HallRoom } from '@/features/exhibitions/components/hall/hall-room';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/salle')({
  loader: async () => fetchHallNotices(),
  head: () => ({ meta: [{ title: pageTitle('La salle') }] }),
  staticData: { measured: false },
  errorComponent: UnauthorizedOrError,
  component: HallPage,
});

function HallPage() {
  const notices = Route.useLoaderData();

  return <HallRoom notices={notices} />;
}
