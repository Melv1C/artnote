import { X } from 'lucide-react';
import { useFormContext, useWatch } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import type { ExhibitionEditorValues } from '@/schemas/exhibition/form';
import type { Image } from '@/schemas/image/image';

import { ImageField } from './image-field';

/** The exhibition's custom cover. Without one, readers see a grid of the first item images. */
export function CoverField() {
  const { control, setValue } = useFormContext<ExhibitionEditorValues>();
  const cover = useWatch({ control, name: 'cover' });

  const setCover = (image: Image | null) => setValue('cover', image, { shouldDirty: true });

  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="text-sm font-medium">Couverture</legend>
      <p className="text-sm text-muted-foreground">
        Sans image choisie ici, la couverture montre les premières images des œuvres.
      </p>
      <ImageField image={cover} onChange={setCover} />
      {cover && (
        <Button type="button" variant="ghost-destructive" size="sm" onClick={() => setCover(null)}>
          <X />
          Retirer la couverture
        </Button>
      )}
    </fieldset>
  );
}
