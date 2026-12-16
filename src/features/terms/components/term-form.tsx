import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useValidatedForm } from '@/components/validated-form';
import { createTerm, updateTerm } from '@/features/terms/actions/term-mutations';
import { termKeys } from '@/features/terms/hooks/use-terms';
import { DUPLICATE_TERM_LABEL } from '@/features/terms/lib/term-label';
import { runMutation } from '@/lib/run-mutation';
import { TermFormSchema } from '@/schemas/term/form';
import type { Term } from '@/schemas/term/term';

interface TermFormProps {
  /** The term to edit; omit to create one. */
  term?: Term;
  /** The label a new term starts with */
  defaultLabel?: string;
  /** What follows a save (with the term's id) or a cancel; the glossary list by default */
  onDone?: (termId?: string) => void;
}

export function TermForm({ term, defaultLabel, onDone }: TermFormProps) {
  const navigate = useNavigate();

  const done =
    onDone ??
    (() => {
      void navigate({ to: '/dashboard/terms' });
    });

  const queryClient = useQueryClient();

  const { onSubmit, isPending, field, fieldError } = useValidatedForm(
    TermFormSchema,
    async data => {
      let duplicate = false;
      let termId = term?.id;

      const saved = await runMutation(
        async () => {
          try {
            if (term) {
              await updateTerm({ data: { ...data, id: term.id } });
            } else {
              termId = await createTerm({ data });
            }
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

      if (saved) {
        done(termId);
      }

      return duplicate ? { label: [DUPLICATE_TERM_LABEL] } : {};
    },
  );

  const termLabel = term ? 'Modifier' : 'Créer';

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="label">Libellé *</Label>
        <Input
          defaultValue={term?.label ?? defaultLabel}
          required
          maxLength={TermFormSchema.shape.label.maxLength ?? undefined}
          {...field('label')}
        />
        {fieldError('label')}
      </div>

      <div className="space-y-2">
        <Label htmlFor="definition">Définition *</Label>
        <Textarea
          defaultValue={term?.definition}
          required
          maxLength={TermFormSchema.shape.definition.maxLength ?? undefined}
          rows={5}
          placeholder="Expliquez le terme à un lecteur qui n’est pas spécialiste…"
          {...field('definition')}
        />
        {fieldError('definition')}
      </div>

      <div className="flex justify-end space-x-4">
        <Button type="button" variant="outline" onClick={() => done()}>
          Annuler
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Enregistrement…' : termLabel}
        </Button>
      </div>
    </form>
  );
}
