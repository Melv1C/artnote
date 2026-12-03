import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useValidatedForm } from '@/components/validated-form';
import { runMutation } from '@/lib/run-mutation';
import { TermFormSchema, type TermWithUsage } from '@/schemas/term';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { createTerm, updateTerm } from '../actions/term-mutations';
import { termKeys } from '../hooks/use-terms';
import { DUPLICATE_TERM_LABEL } from '../lib/term-label';

interface TermFormProps {
  /** The term to edit; omit to create one. */
  term?: TermWithUsage;
}

export function TermForm({ term }: TermFormProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { onSubmit, isPending, field, fieldError } = useValidatedForm(
    TermFormSchema,
    async data => {
      let duplicate = false;
      const saved = await runMutation(
        async () => {
          try {
            await (term ? updateTerm({ data: { ...data, id: term.id } }) : createTerm({ data }));
          } catch (error) {
            duplicate = error instanceof Error && error.message === DUPLICATE_TERM_LABEL;
            throw error;
          }
          await queryClient.invalidateQueries({ queryKey: termKeys.all });
        },
        {
          success: term ? 'Terme modifié' : 'Terme créé',
          failure: 'Le terme n’a pas pu être enregistré.',
        },
      );
      if (saved) await navigate({ to: '/dashboard/terms' });
      if (duplicate) return { label: [DUPLICATE_TERM_LABEL] };
    },
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="label">Libellé *</Label>
        <Input defaultValue={term?.label} required maxLength={80} {...field('label')} />
        {fieldError('label')}
      </div>

      <div className="space-y-2">
        <Label htmlFor="definition">Définition *</Label>
        <Textarea
          defaultValue={term?.definition}
          required
          maxLength={500}
          rows={5}
          placeholder="Expliquez le terme à un lecteur qui n’est pas spécialiste…"
          {...field('definition')}
        />
        {fieldError('definition')}
      </div>

      <div className="flex justify-end space-x-4">
        <Button
          type="button"
          variant="outline"
          onClick={() => navigate({ to: '/dashboard/terms' })}
        >
          Annuler
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Enregistrement…' : term ? 'Modifier' : 'Créer'}
        </Button>
      </div>
    </form>
  );
}
