import { notifySubscribers } from '@/features/notifications/actions/notify-subscribers';
import { isNewPublication } from '@/features/notifications/lib/notice-notification';
import { termIdsIn } from '@/features/terms/lib/term-ids';
import type { Prisma } from '@/generated/prisma/client';
import { dashboardAccessMiddleware } from '@/lib/auth/functions';
import { env } from '@/lib/env/env';
import { readImageUpload, uploadPublicImage } from '@/lib/image/upload';
import { prisma } from '@/lib/db/prisma';
import { ArtworkFormSchema, type ArtworkForm } from '@/schemas/artwork';
import { type ArtworkStatus, ArtworkStatusSchema, emptyToNull, IdSchema } from '@/schemas/common';
import { ImageSchema } from '@/schemas/image';
import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { getRequestHeader } from '@tanstack/react-start/server';
import { z } from '@/lib/zod';
import { nextPublishedAt, ownedBy } from '../lib/artwork-status';
import { ARTWORK_IMAGE_FOLDER } from '../lib/image-attachments';
import { clientIpFrom } from '../lib/view-count';
import { recordView } from './view-count';

/**
 * Load a notice for a mutation. Writers only change their own notices: another writer's notice
 * is reported as not found, like a missing one.
 */
async function findOwnArtwork(artworkId: string, userId: string) {
  const artwork = await prisma.artwork.findFirst({
    where: ownedBy(userId, artworkId),
    select: { id: true, publishedAt: true },
  });
  if (!artwork) throw notFound();
  return artwork;
}

/** The columns a writer edits, from the form or from a notice being copied. */
const toArtworkFields = (fields: Omit<ArtworkForm, 'images' | 'artistIds'>) => ({
  title: fields.title,
  creationYear: emptyToNull(fields.creationYear),
  medium: emptyToNull(fields.medium),
  dimensions: emptyToNull(fields.dimensions),
  notice: emptyToNull(fields.notice),
  sources: emptyToNull(fields.sources),
  status: fields.status,
  placeId: fields.placeId,
});

const toImageRows = (artworkId: string, images: ArtworkForm['images']) =>
  images.map(({ imageId, sortOrder, isMain, legend, source }) => ({
    artworkId,
    imageId,
    sortOrder,
    isMain,
    legend,
    source,
  }));

const toArtistRows = (artworkId: string, artistIds: string[]) =>
  artistIds.map(artistId => ({ artworkId, artistId }));

/**
 * The publication date a notice gets on moving to `status`, and the notification a first
 * publication sends once the change is saved.
 */
function publication(status: ArtworkStatus, previous: Date | null) {
  const publishedAt = nextPublishedAt(status, previous);
  return {
    publishedAt,
    notify: (artworkId: string) => {
      if (isNewPublication(previous, publishedAt)) void notifySubscribers(artworkId);
    },
  };
}

/**
 * Make a notice's term links match the terms its HTML marks. Ids of deleted or
 * unknown terms are dropped.
 */
async function syncArtworkTerms(
  tx: Prisma.TransactionClient,
  artworkId: string,
  notice: string | null,
) {
  const terms = await tx.term.findMany({
    where: { id: { in: termIdsIn(notice) } },
    select: { id: true },
  });
  await tx.artworkTerm.deleteMany({ where: { artworkId } });
  await tx.artworkTerm.createMany({ data: terms.map(({ id }) => ({ artworkId, termId: id })) });
}

export const createArtwork = createServerFn({ method: 'POST' })
  .middleware([dashboardAccessMiddleware])
  .validator(ArtworkFormSchema)
  .handler(async ({ data: form, context: { user } }) => {
    const { publishedAt, notify } = publication(form.status, null);
    const artworkId = await prisma.$transaction(async tx => {
      const artwork = await tx.artwork.create({
        data: { ...toArtworkFields(form), publishedAt, writerId: user.id },
      });
      await tx.artworkImage.createMany({ data: toImageRows(artwork.id, form.images) });
      await tx.artworkArtist.createMany({ data: toArtistRows(artwork.id, form.artistIds) });
      await syncArtworkTerms(tx, artwork.id, form.notice);
      return artwork.id;
    });
    notify(artworkId);
  });

export const updateArtwork = createServerFn({ method: 'POST' })
  .middleware([dashboardAccessMiddleware])
  .validator(z.object({ artworkId: IdSchema, data: ArtworkFormSchema }))
  .handler(async ({ data: { artworkId, data: form }, context: { user } }) => {
    const existing = await findOwnArtwork(artworkId, user.id);
    const { publishedAt, notify } = publication(form.status, existing.publishedAt);

    await prisma.$transaction(async tx => {
      await tx.artwork.update({
        where: { id: artworkId },
        data: { ...toArtworkFields(form), publishedAt },
      });
      await tx.artworkImage.deleteMany({ where: { artworkId } });
      await tx.artworkImage.createMany({ data: toImageRows(artworkId, form.images) });
      await tx.artworkArtist.deleteMany({ where: { artworkId } });
      await tx.artworkArtist.createMany({ data: toArtistRows(artworkId, form.artistIds) });
      await syncArtworkTerms(tx, artworkId, form.notice);
    });
    notify(artworkId);
  });

export const deleteArtwork = createServerFn({ method: 'POST' })
  .middleware([dashboardAccessMiddleware])
  .validator(IdSchema)
  .handler(async ({ data: artworkId, context: { user } }) => {
    await findOwnArtwork(artworkId, user.id);
    // Image attachments, artist and term links and view records cascade
    await prisma.artwork.delete({ where: { id: artworkId } });
  });

/**
 * Copy one of the writer's notices as a new draft of theirs, with the same artist credits and
 * image attachments (the same images, not new uploads). Returns the copy's id.
 */
export const duplicateArtwork = createServerFn({ method: 'POST' })
  .middleware([dashboardAccessMiddleware])
  .validator(IdSchema)
  .handler(async ({ data: artworkId, context: { user } }) => {
    const original = await prisma.artwork.findFirst({
      where: ownedBy(user.id, artworkId),
      include: { artists: true, images: true },
    });
    if (!original) throw notFound();

    return prisma.$transaction(async tx => {
      const copy = await tx.artwork.create({
        data: {
          ...toArtworkFields({
            ...original,
            title: `${original.title} (copie)`,
            status: ArtworkStatusSchema.enum.DRAFT,
          }),
          writerId: user.id,
        },
      });
      await tx.artworkImage.createMany({ data: toImageRows(copy.id, original.images) });
      await tx.artworkArtist.createMany({
        data: toArtistRows(
          copy.id,
          original.artists.map(({ artistId }) => artistId),
        ),
      });
      await syncArtworkTerms(tx, copy.id, copy.notice);
      return copy.id;
    });
  });

export const changeArtworkStatus = createServerFn({ method: 'POST' })
  .middleware([dashboardAccessMiddleware])
  .validator(z.object({ artworkId: IdSchema, status: ArtworkStatusSchema }))
  .handler(async ({ data: { artworkId, status }, context: { user } }) => {
    const existing = await findOwnArtwork(artworkId, user.id);
    const { publishedAt, notify } = publication(status, existing.publishedAt);
    await prisma.artwork.update({ where: { id: artworkId }, data: { status, publishedAt } });
    notify(artworkId);
  });

const ImageUploadSchema = z.instanceof(FormData);

/** Upload an image to the object storage and record it. Attach it to a notice through `updateArtwork`. */
export const uploadArtworkImage = createServerFn({ method: 'POST' })
  .middleware([dashboardAccessMiddleware])
  .validator(ImageUploadSchema)
  .handler(async ({ data: formData }) => {
    const file = await readImageUpload(formData);
    const upload = await uploadPublicImage(ARTWORK_IMAGE_FOLDER, file);
    const image = await prisma.image.create({
      data: {
        url: upload.url,
        size: file.size,
        mimeType: file.mimeType,
        width: file.width,
        height: file.height,
      },
    });
    return ImageSchema.parse(image);
  });

/**
 * Count a public view of a published notice. Public, called once by the notice page on mount
 * (not from its loader, which the router also runs to preload on hover).
 */
export const recordNoticeView = createServerFn({ method: 'POST' })
  .validator(IdSchema)
  .handler(async ({ data: artworkId }) => {
    await recordView({
      artworkId,
      clientIp: env.CLIENT_IP_HEADER ? clientIpFrom(getRequestHeader(env.CLIENT_IP_HEADER)) : null,
    });
  });
