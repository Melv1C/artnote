import { Link, createFileRoute } from '@tanstack/react-router';
import { Plus } from 'lucide-react';

import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { fetchOwnExhibitions } from '@/features/exhibitions/actions/exhibition-queries';
import { ExhibitionsList } from '@/features/exhibitions/components/exhibitions-list';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/dashboard/expositions/')({
  loader: async () => fetchOwnExhibitions(),
  head: () => ({ meta: [{ title: pageTitle('Expositions') }] }),
  component: ExhibitionsPage,
});

function ExhibitionsPage() {
  const exhibitions = Route.useLoaderData();

  return (
    <div className="space-y-8">
      <PageHeader
        title="Expositions"
        description="Des séries de textes sur des œuvres, de l’introduction à la conclusion."
        actions={
          <Button asChild>
            <Link to="/dashboard/expositions/create">
              <Plus />
              Nouvelle exposition
            </Link>
          </Button>
        }
      />
      <ExhibitionsList exhibitions={exhibitions} />
    </div>
  );
}
