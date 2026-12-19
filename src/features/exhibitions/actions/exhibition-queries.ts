import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';

import { dashboardAccessMiddleware } from '@/lib/auth/functions';
import { prisma } from '@/lib/db/prisma';
import { IdSchema } from '@/schemas/common';
import { ExhibitionSchema } from '@/schemas/exhibition/exhibition';

export const fetchOwnExhibitions = createServerFn({ method: 'GET' })
  .middleware([dashboardAccessMiddleware])
  .handler(async ({ context: { user } }) => {
    const exhibitions = await prisma.exhibition.findMany({
      where: { writerId: user.id },
      orderBy: { updatedAt: 'desc' },
    });

    return ExhibitionSchema.array().parse(exhibitions);
  });

export const fetchOwnExhibition = createServerFn({ method: 'GET' })
  .middleware([dashboardAccessMiddleware])
  .validator(IdSchema)
  .handler(async ({ data: exhibitionId, context: { user } }) => {
    const exhibition = await prisma.exhibition.findFirst({
      where: { id: exhibitionId, writerId: user.id },
    });

    if (!exhibition) {
      throw notFound();
    }

    return ExhibitionSchema.parse(exhibition);
  });

export const fetchPublishedExhibitions = createServerFn({ method: 'GET' }).handler(async () => {
  const exhibitions = await prisma.exhibition.findMany({
    where: { status: 'PUBLISHED' },
    orderBy: { publishedAt: 'desc' },
  });

  return ExhibitionSchema.array().parse(exhibitions);
});

export const fetchPublishedExhibition = createServerFn({ method: 'GET' })
  .validator(IdSchema)
  .handler(async ({ data: exhibitionId }) => {
    const exhibition = await prisma.exhibition.findFirst({
      where: { id: exhibitionId, status: 'PUBLISHED' },
    });

    if (!exhibition) {
      throw notFound();
    }

    return ExhibitionSchema.parse(exhibition);
  });
