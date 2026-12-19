import { useFormContext, useWatch } from 'react-hook-form';

import type { ExhibitionEditorValues } from '@/schemas/exhibition/form';

import { ImageField } from './image-field';

/** The exhibition's custom cover. Without one, readers see a grid of the first item images. */
export function CoverField() {
  const { control, setValue } = useFormContext<ExhibitionEditorValues>();
  const cover = useWatch({ control, name: 'cover' });

  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="text-sm font-medium">Couverture</legend>
      <p className="text-sm text-muted-foreground">
        Sans image choisie ici, la couverture montre les premières images des œuvres.
      </p>
      <ImageField
        image={cover}
        removeLabel="Retirer la couverture"
        onChange={image => setValue('cover', image, { shouldDirty: true })}
      />
    </fieldset>
  );
}
