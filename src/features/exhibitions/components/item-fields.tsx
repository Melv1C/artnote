import { useFormContext, useWatch } from 'react-hook-form';

import { ArtistSelector } from '@/components/artist-selector';
import { NoticeTextEditor } from '@/components/notice-text/notice-text-editor';
import { PlaceSelector } from '@/components/place-selector';
import { RichTextEditor } from '@/components/rich-text/rich-text-editor';
import { RichTextLineEditor } from '@/components/rich-text/rich-text-line-editor';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import type { ExhibitionEditorValues } from '@/schemas/exhibition/form';
import type { Image } from '@/schemas/image/image';

import { ImageField } from './image-field';

const CREDITS = [
  { name: 'legend', label: 'Légende' },
  { name: 'source', label: 'Source' },
] as const;

/** The one field of the form's text item at `index`. */
export function TextItemField({ index }: { index: number }) {
  const { control } = useFormContext<ExhibitionEditorValues>();

  return (
    <FormField
      control={control}
      name={`items.${index}.text`}
      render={({ field }) => (
        <FormItem ref={field.ref} tabIndex={-1}>
          <RichTextEditor
            label={`Texte ${index + 1}`}
            value={field.value}
            onChange={field.onChange}
          />
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/** The fields of the form's painting at `index`. */
export function PaintingFields({ index }: { index: number }) {
  const { control, getValues, setValue } = useFormContext<ExhibitionEditorValues>();
  const image = useWatch({ control, name: `items.${index}.image` });
  const id = getValues(`items.${index}.id`);

  // WARNING: an upload can end after the writer moved or removed the item, so find it by its id
  const setImage = (next: Image | null) => {
    const current = getValues('items').findIndex(item => item.id === id);

    if (current !== -1) {
      setValue(`items.${current}.image`, next, { shouldDirty: true });
    }
  };

  return (
    <div className="space-y-6">
      <FormField
        control={control}
        name={`items.${index}.title`}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Titre de l’œuvre *</FormLabel>
            <FormControl>
              <Input {...field} value={field.value ?? ''} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name={`items.${index}.artists`}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Artistes</FormLabel>
            <FormControl>
              <ArtistSelector selectedArtists={field.value} onChange={field.onChange} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <ImageField image={image} removeLabel="Retirer l’image" onChange={setImage} />
      {image &&
        CREDITS.map(({ name, label }) => (
          <FormField
            key={name}
            control={control}
            name={`items.${index}.${name}`}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{label} de l’image</FormLabel>
                <RichTextLineEditor
                  label={`${label} de l’œuvre ${index + 1}`}
                  value={field.value}
                  onChange={field.onChange}
                />
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
      <FormField
        control={control}
        name={`items.${index}.text`}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Texte</FormLabel>
            <NoticeTextEditor
              label={`Texte de l’œuvre ${index + 1}`}
              value={field.value}
              onChange={field.onChange}
              images={image ? [image] : []}
            />
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name={`items.${index}.place`}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Lieu de conservation</FormLabel>
            <FormControl>
              <PlaceSelector selectedPlace={field.value} onChange={field.onChange} />
            </FormControl>
          </FormItem>
        )}
      />
    </div>
  );
}
