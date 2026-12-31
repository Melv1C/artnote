import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';

import { COVER_GRID_SIZE } from '@/features/exhibitions/lib/exhibition-cover';
import type { Prisma } from '@/generated/prisma/client';
import { dashboardAccessMiddleware } from '@/lib/auth/functions';
import { prisma } from '@/lib/db/prisma';
import { IdSchema } from '@/schemas/common';
import {
  ExhibitionSchema,
  OwnExhibitionSummarySchema,
  PublishedExhibitionSummarySchema,
} from '@/schemas/exhibition/exhibition';

import { readerExhibition } from './reader-exhibition';

const exhibitionInclude = {
  cover: true,
  items: {
    include: {
      image: true,
      place: true,
      artists: { include: { artist: true }, orderBy: { artist: { lastName: 'asc' } } },
    },
    orderBy: { sortOrder: 'asc' },
  },
} satisfies Prisma.ExhibitionInclude;

export const fetchOwnExhibitions = createServerFn({ method: 'GET' })
  .middleware([dashboardAccessMiddleware])
  .handler(async ({ context: { user } }) => {
    const exhibitions = await prisma.exhibition.findMany({
      where: { writerId: user.id },
      orderBy: { updatedAt: 'desc' },
      select: { id: true, title: true, status: true },
    });

    return OwnExhibitionSummarySchema.array().parse(exhibitions);
  });

export const fetchOwnExhibition = createServerFn({ method: 'GET' })
  .middleware([dashboardAccessMiddleware])
  .validator(IdSchema)
  .handler(async ({ data: exhibitionId, context: { user } }) => {
    const exhibition = await prisma.exhibition.findFirst({
      where: { id: exhibitionId, writerId: user.id },
      include: exhibitionInclude,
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
    select: {
      id: true,
      title: true,
      cover: true,
      items: {
        where: { imageId: { not: null } },
        orderBy: { sortOrder: 'asc' },
        take: COVER_GRID_SIZE,
        select: { image: true },
      },
    },
  });

  return PublishedExhibitionSummarySchema.array().parse(exhibitions);
});

/** Whether readers have an exhibition to see: the site's navigation leaves « Expositions » out until then. */
export const hasPublishedExhibitions = createServerFn({ method: 'GET' }).handler(async () => {
  const exhibition = await prisma.exhibition.findFirst({
    where: { status: 'PUBLISHED' },
    select: { id: true },
  });

  return exhibition !== null;
});

export const fetchPublishedExhibition = createServerFn({ method: 'GET' })
  .validator(IdSchema)
  .handler(async ({ data: exhibitionId }) => {
    const exhibition = await prisma.exhibition.findFirst({
      where: { id: exhibitionId, status: 'PUBLISHED' },
      include: exhibitionInclude,
    });

    if (!exhibition) {
      throw notFound();
    }

    return readerExhibition(ExhibitionSchema.parse(exhibition));
  });
