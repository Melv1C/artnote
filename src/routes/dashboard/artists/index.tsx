import { Link, createFileRoute } from '@tanstack/react-router';
import { Plus } from 'lucide-react';

import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { ArtistsTable } from '@/features/artists/components/artists-table';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/dashboard/artists/')({
  head: () => ({ meta: [{ title: pageTitle('Artistes') }] }),
  component: ArtistsPage,
});

function ArtistsPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Artistes"
        description="Les artistes que les notices citent, avec leurs dates."
        actions={
          <Button asChild>
            <Link to="/dashboard/artists/create">
              <Plus />
              Nouvel artiste
            </Link>
          </Button>
        }
      />
      <ArtistsTable />
    </div>
  );
}
