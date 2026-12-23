import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useRouter } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';

import { editorPresets } from '@/components/rich-text/formatting';
import { RichTextEditor } from '@/components/rich-text/rich-text-editor';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  createExhibition,
  updateExhibition,
} from '@/features/exhibitions/actions/exhibition-mutations';
import { exhibitionEditorValues } from '@/features/exhibitions/lib/exhibition-editor-values';
import { EXHIBITION_STATUS_LABEL } from '@/features/exhibitions/lib/exhibition-status';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { runMutation } from '@/lib/run-mutation';
import type { Exhibition } from '@/schemas/exhibition/exhibition';
import { ExhibitionEditorSchema, type ExhibitionEditorValues } from '@/schemas/exhibition/form';
import { ExhibitionStatusSchema } from '@/schemas/exhibition/status';

import { CoverField } from './cover-field';
import { ItemsEditor } from './items-editor';

/** The exhibition's title, texts, items and status. Omit `exhibition` to create one. */
export function ExhibitionEditor({ exhibition }: { exhibition?: Exhibition }) {
  const navigate = useNavigate();
  const router = useRouter();

  const form = useForm<ExhibitionEditorValues>({
    resolver: zodResolver(ExhibitionEditorSchema),
    defaultValues: exhibitionEditorValues(exhibition),
  });

  const savedRef = useLeaveGuard(
    form.formState.isDirty,
    'Les modifications apportées à cette exposition seront perdues.',
  );

  const handleSubmit = async (data: ExhibitionEditorValues) => {
    savedRef.current = await runMutation(
      async () => {
        await (exhibition
          ? updateExhibition({ data: { ...data, id: exhibition.id } })
          : createExhibition({ data }));

        await router.invalidate();
      },
      {
        success: exhibition ? 'Exposition modifiée' : 'Exposition créée',
        failure: 'L’exposition n’a pas pu être enregistrée.',
      },
    );

    if (savedRef.current) {
      await navigate({ to: '/dashboard/expositions' });
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={event => {
          void form.handleSubmit(handleSubmit)(event);
        }}
        noValidate
        className="space-y-6"
      >
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Titre *</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <CoverField />

        <FormField
          control={form.control}
          name="startText"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Texte d’introduction</FormLabel>
              <FormControl>
                <RichTextEditor
                  label="Texte d’introduction"
                  value={field.value ?? null}
                  onChange={value => field.onChange(value ?? '')}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <ItemsEditor />

        <FormField
          control={form.control}
          name="endText"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Texte de conclusion</FormLabel>
              <FormControl>
                <RichTextEditor
                  label="Texte de conclusion"
                  value={field.value ?? null}
                  onChange={value => field.onChange(value ?? '')}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="bibliography"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Bibliographie générale</FormLabel>
              <FormControl>
                <RichTextEditor
                  label="Bibliographie générale"
                  value={field.value ?? null}
                  onChange={value => field.onChange(value ?? '')}
                  features={editorPresets.bibliography}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Statut</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {ExhibitionStatusSchema.options.map(status => (
                    <SelectItem key={status} value={status}>
                      {EXHIBITION_STATUS_LABEL[status]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end space-x-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              void navigate({ to: '/dashboard/expositions' });
            }}
          >
            Annuler
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {exhibition ? 'Enregistrer' : 'Créer'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
