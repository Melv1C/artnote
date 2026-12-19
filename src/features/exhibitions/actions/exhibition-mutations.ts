import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';

import { notifySubscribers } from '@/features/notifications/actions/notify-subscribers';
import { isNewPublication } from '@/features/notifications/lib/notice-notification';
import { dashboardAccessMiddleware } from '@/lib/auth/functions';
import { orNotFound } from '@/lib/db/errors';
import { prisma } from '@/lib/db/prisma';
import { emptyToNull, IdSchema } from '@/schemas/common';
import {
  ExhibitionFormSchema,
  UpdateExhibitionSchema,
  type ExhibitionForm,
} from '@/schemas/exhibition/form';

const toExhibitionData = (form: ExhibitionForm) => ({
  title: form.title,
  coverId: form.cover?.id ?? null,
  startText: emptyToNull(form.startText),
  endText: emptyToNull(form.endText),
  bibliography: emptyToNull(form.bibliography),
  status: form.status,
});

const toItemRows = (items: ExhibitionForm['items']) =>
  items.map(({ image, artwork, place, artists, ...item }, sortOrder) => ({
    ...item,
    legend: image && item.legend,
    source: image && item.source,
    sortOrder,
    imageId: image?.id,
    artworkId: artwork?.id,
    placeId: place?.id,
    artists: { create: artists.map(({ id }) => ({ artistId: id })) },
  }));

export const createExhibition = createServerFn({ method: 'POST' })
  .middleware([dashboardAccessMiddleware])
  .validator(ExhibitionFormSchema)
  .handler(async ({ data, context: { user } }) => {
    const { id, publishedAt } = await prisma.exhibition.create({
      data: {
        ...toExhibitionData(data),
        publishedAt: data.status === 'PUBLISHED' ? new Date() : null,
        writerId: user.id,
        items: { create: toItemRows(data.items) },
      },
    });

    if (isNewPublication(null, publishedAt)) {
      void notifySubscribers('exhibition', id);
    }
  });

/** A publication keeps its first date, so a republished exhibition keeps its place in the list. */
export const updateExhibition = createServerFn({ method: 'POST' })
  .middleware([dashboardAccessMiddleware])
  .validator(UpdateExhibitionSchema)
  .handler(async ({ data: { id, ...form }, context: { user } }) => {
    const current = await prisma.exhibition.findFirst({ where: { id, writerId: user.id } });

    if (!current) {
      throw notFound();
    }

    const { publishedAt } = await prisma.exhibition.update({
      where: { id },
      data: {
        ...toExhibitionData(form),
        publishedAt: current.publishedAt ?? (form.status === 'PUBLISHED' ? new Date() : null),
        items: { deleteMany: {}, create: toItemRows(form.items) },
      },
    });

    if (isNewPublication(current.publishedAt, publishedAt)) {
      void notifySubscribers('exhibition', id);
    }
  });

export const deleteExhibition = createServerFn({ method: 'POST' })
  .middleware([dashboardAccessMiddleware])
  .validator(IdSchema)
  .handler(async ({ data: id, context: { user } }) => {
    await orNotFound(prisma.exhibition.delete({ where: { id, writerId: user.id } }));
  });
