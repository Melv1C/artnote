import { createFileRoute } from '@tanstack/react-router';

import { FormPage } from '@/components/layout/form-page';
import { fetchTerm } from '@/features/terms/actions/term-queries';
import { TermForm } from '@/features/terms/components/term-form';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/dashboard/terms/$termId')({
  loader: async ({ params }) => fetchTerm({ data: params.termId }),
  head: () => ({ meta: [{ title: pageTitle('Modifier le terme') }] }),
  component: EditTermPage,
});

function EditTermPage() {
  const term = Route.useLoaderData();

  return (
    <FormPage title={term.label} description="Modifier le terme">
      <TermForm term={term} />
    </FormPage>
  );
}
