import { createFileRoute } from '@tanstack/react-router';

import { FormPage } from '@/components/layout/form-page';
import { fetchOwnExhibition } from '@/features/exhibitions/actions/exhibition-queries';
import { ExhibitionEditor } from '@/features/exhibitions/components/exhibition-form';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/dashboard/expositions/$exhibitionId')({
  loader: async ({ params }) => fetchOwnExhibition({ data: params.exhibitionId }),
  head: () => ({ meta: [{ title: pageTitle('Modifier l’exposition') }] }),
  component: EditExhibitionPage,
});

function EditExhibitionPage() {
  const exhibition = Route.useLoaderData();

  return (
    <FormPage title={exhibition.title} description="Modifier l’exposition">
      <ExhibitionEditor exhibition={exhibition} />
    </FormPage>
  );
}
