import { createFileRoute } from '@tanstack/react-router';

import { FormPage } from '@/components/layout/form-page';
import { TermForm } from '@/features/terms/components/term-form';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/dashboard/terms/create')({
  head: () => ({ meta: [{ title: pageTitle('Nouveau terme') }] }),
  component: CreateTermPage,
});

function CreateTermPage() {
  return (
    <FormPage title="Nouveau terme" description="Un mot d’art et sa définition, en termes simples.">
      <TermForm />
    </FormPage>
  );
}
