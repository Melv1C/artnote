import { Link, createFileRoute } from '@tanstack/react-router';
import { Plus } from 'lucide-react';

import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { TermsTable } from '@/features/terms/components/terms-table';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/dashboard/terms/')({
  head: () => ({ meta: [{ title: pageTitle('Glossaire') }] }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Glossaire"
        description="Les termes d’art expliqués aux lecteurs qui ne sont pas spécialistes."
        actions={
          <Button asChild>
            <Link to="/dashboard/terms/create">
              <Plus />
              Nouveau terme
            </Link>
          </Button>
        }
      />
      <TermsTable />
    </div>
  );
}
