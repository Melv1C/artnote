import type { Prisma } from '@/generated/prisma/client';
import { dashboardAccessMiddleware } from '@/lib/auth-functions';
import { pageWindow, paginate } from '@/lib/pagination';
import { prisma } from '@/lib/prisma';
import { idsContaining } from '@/lib/text-search';
import { IdSchema } from '@/schemas/common';
import { TermFiltersSchema, TermWithUsageSchema } from '@/schemas/term';
import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';

// No notice links to a term yet: the usage count reads 0 until they do
const withUsage = <T extends object>(term: T) => ({ ...term, usageCount: 0 });

export const fetchTerms = createServerFn({ method: 'GET' })
  .middleware([dashboardAccessMiddleware])
  .validator(TermFiltersSchema)
  .handler(async ({ data: filters }) => {
    const ids = await idsContaining('term', ['label', 'definition'], filters.search);
    const where: Prisma.TermWhereInput = ids ? { id: { in: ids } } : {};

    const [totalCount, terms] = await Promise.all([
      prisma.term.count({ where }),
      prisma.term.findMany({
        where,
        orderBy: { label: 'asc' },
        ...pageWindow(filters.page, filters.limit),
      }),
    ]);

    return {
      terms: TermWithUsageSchema.array().parse(terms.map(withUsage)),
      pagination: paginate(filters.page, filters.limit, totalCount),
    };
  });

export const fetchTerm = createServerFn({ method: 'GET' })
  .middleware([dashboardAccessMiddleware])
  .validator(IdSchema)
  .handler(async ({ data: termId }) => {
    const term = await prisma.term.findUnique({ where: { id: termId } });
    if (!term) throw notFound();
    return TermWithUsageSchema.parse(withUsage(term));
  });
