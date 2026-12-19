import { createFileRoute } from '@tanstack/react-router';

import { FormPage } from '@/components/layout/form-page';
import { ExhibitionEditor } from '@/features/exhibitions/components/exhibition-form';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/dashboard/expositions/create')({
  head: () => ({ meta: [{ title: pageTitle('Nouvelle exposition') }] }),
  component: CreateExhibitionPage,
});

function CreateExhibitionPage() {
  return (
    <FormPage
      title="Nouvelle exposition"
      description="Son titre, son introduction, ses œuvres, sa conclusion et sa bibliographie."
    >
      <ExhibitionEditor />
    </FormPage>
  );
}
