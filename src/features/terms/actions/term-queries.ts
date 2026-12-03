import type { Prisma } from '@/generated/prisma/client';
import { dashboardAccessMiddleware } from '@/lib/auth-functions';
import { pageWindow, paginate } from '@/lib/pagination';
import { prisma } from '@/lib/prisma';
import { idsContaining } from '@/lib/text-search';
import { IdSchema } from '@/schemas/common';
import { TermFiltersSchema, TermWithUsageSchema } from '@/schemas/term';
import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';

// Every writer's notices, drafts included; only the count leaves the server (ADR 0003)
const usage = { _count: { select: { artworks: true } } } as const;
const withUsage = <T extends { _count: { artworks: number } }>({ _count, ...term }: T) => ({
  ...term,
  usageCount: _count.artworks,
});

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
        include: usage,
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
    const term = await prisma.term.findUnique({ where: { id: termId }, include: usage });
    if (!term) throw notFound();
    return TermWithUsageSchema.parse(withUsage(term));
  });
