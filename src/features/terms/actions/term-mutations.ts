import { requirePermission } from '@/lib/auth/functions';
import { prisma } from '@/lib/db/prisma';
import { orNotFound } from '@/lib/db/errors';
import { idsContaining } from '@/lib/db/text-search';
import { IdSchema } from '@/schemas/common';
import { TermFormSchema, UpdateTermSchema } from '@/schemas/term/form';
import { createServerFn } from '@tanstack/react-start';
import { DUPLICATE_TERM_LABEL, sameTermLabel } from '../lib/term-label';

const requireTermManager = requirePermission({ term: ['manage'] });

/** Throws when a term other than `termId` has `label`, ignoring case and accents. */
async function assertLabelFree(label: string, termId?: string) {
  const ids = (await idsContaining('term', ['label'], label)) ?? [];
  const candidates = await prisma.term.findMany({
    where: { id: { in: ids.filter(id => id !== termId) } },
    select: { label: true },
  });
  if (candidates.some(term => sameTermLabel(term.label, label))) {
    throw new Error(DUPLICATE_TERM_LABEL);
  }
}

export const createTerm = createServerFn({ method: 'POST' })
  .middleware([requireTermManager])
  .validator(TermFormSchema)
  .handler(async ({ data, context: { user } }) => {
    await assertLabelFree(data.label);
    const term = await prisma.term.create({
      data: { ...data, createdById: user.id, updatedById: user.id },
    });
    return term.id;
  });

export const updateTerm = createServerFn({ method: 'POST' })
  .middleware([requireTermManager])
  .validator(UpdateTermSchema)
  .handler(async ({ data: { id, ...form }, context: { user } }) => {
    await assertLabelFree(form.label, id);
    await orNotFound(
      prisma.term.update({ where: { id }, data: { ...form, updatedById: user.id } }),
    );
  });

export const deleteTerm = createServerFn({ method: 'POST' })
  .middleware([requireTermManager])
  .validator(IdSchema)
  .handler(async ({ data: termId }) => {
    await orNotFound(prisma.term.delete({ where: { id: termId } }));
  });
