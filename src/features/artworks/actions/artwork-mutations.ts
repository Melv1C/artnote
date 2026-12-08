import { notifySubscribers } from '@/features/notifications/actions/notify-subscribers';
import { isNewPublication } from '@/features/notifications/lib/notice-notification';
import { termIdsIn } from '@/features/terms/lib/term-ids';
import type { Prisma } from '@/generated/prisma/client';
import { dashboardAccessMiddleware } from '@/lib/auth-functions';
import { env } from '@/lib/env';
import { imageDimensions } from '@/lib/image-dimensions';
import { readImageUpload, uploadPublicImage } from '@/lib/image-upload';
import { prisma } from '@/lib/prisma';
import { ArtworkFormSchema, type ArtworkForm } from '@/schemas/artwork';
import { ArtworkStatusSchema, emptyToNull, IdSchema } from '@/schemas/common';
import { ImageSchema } from '@/schemas/image';
import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { getRequestHeader } from '@tanstack/react-start/server';
import { z } from '@/lib/zod';
import { nextPublishedAt, ownedBy } from '../lib/artwork-status';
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

const toArtworkFields = (form: ArtworkForm) => ({
  title: form.title,
  creationYear: emptyToNull(form.creationYear),
  medium: emptyToNull(form.medium),
  dimensions: emptyToNull(form.dimensions),
  notice: emptyToNull(form.notice),
  sources: emptyToNull(form.sources),
  status: form.status,
  placeId: form.placeId,
});

const toImageRows = (artworkId: string, userId: string, form: ArtworkForm) =>
  form.images.map(image => ({
    artworkId,
    imageId: image.imageId,
    sortOrder: image.sortOrder,
    isMain: image.isMain,
    legend: image.legend,
    source: image.source,
    createdById: userId,
    updatedById: userId,
  }));

const toArtistRows = (artworkId: string, form: ArtworkForm) =>
  form.artistIds.map(artistId => ({ artworkId, artistId, role: null }));

/**
 * Make a notice's term links match the terms its HTML marks (ADR 0014). Ids of deleted or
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
    const publishedAt = nextPublishedAt(form.status, null);
    const artworkId = await prisma.$transaction(async tx => {
      const artwork = await tx.artwork.create({
        data: { ...toArtworkFields(form), publishedAt, writerId: user.id },
      });
      await tx.artworkImage.createMany({ data: toImageRows(artwork.id, user.id, form) });
      await tx.artworkArtist.createMany({ data: toArtistRows(artwork.id, form) });
      await syncArtworkTerms(tx, artwork.id, form.notice);
      return artwork.id;
    });
    if (isNewPublication(null, publishedAt)) await notifySubscribers(artworkId);
  });

export const updateArtwork = createServerFn({ method: 'POST' })
  .middleware([dashboardAccessMiddleware])
  .validator(z.object({ artworkId: IdSchema, data: ArtworkFormSchema }))
  .handler(async ({ data: { artworkId, data: form }, context: { user } }) => {
    const existing = await findOwnArtwork(artworkId, user.id);
    const publishedAt = nextPublishedAt(form.status, existing.publishedAt);

    await prisma.$transaction(async tx => {
      await tx.artwork.update({
        where: { id: artworkId },
        data: { ...toArtworkFields(form), publishedAt },
      });
      await tx.artworkImage.deleteMany({ where: { artworkId } });
      await tx.artworkImage.createMany({ data: toImageRows(artworkId, user.id, form) });
      await tx.artworkArtist.deleteMany({ where: { artworkId } });
      await tx.artworkArtist.createMany({ data: toArtistRows(artworkId, form) });
      await syncArtworkTerms(tx, artworkId, form.notice);
    });
    if (isNewPublication(existing.publishedAt, publishedAt)) await notifySubscribers(artworkId);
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
          title: `${original.title} (copie)`,
          creationYear: original.creationYear,
          medium: original.medium,
          dimensions: original.dimensions,
          notice: original.notice,
          sources: original.sources,
          status: ArtworkStatusSchema.enum.DRAFT,
          placeId: original.placeId,
          writerId: user.id,
        },
      });
      await tx.artworkImage.createMany({
        data: original.images.map(({ imageId, sortOrder, isMain, legend, source }) => ({
          artworkId: copy.id,
          imageId,
          sortOrder,
          isMain,
          legend,
          source,
          createdById: user.id,
          updatedById: user.id,
        })),
      });
      await tx.artworkArtist.createMany({
        data: original.artists.map(({ artistId, role }) => ({
          artworkId: copy.id,
          artistId,
          role,
        })),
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
    const publishedAt = nextPublishedAt(status, existing.publishedAt);
    await prisma.artwork.update({ where: { id: artworkId }, data: { status, publishedAt } });
    if (isNewPublication(existing.publishedAt, publishedAt)) await notifySubscribers(artworkId);
  });

const ImageUploadSchema = z.instanceof(FormData);

/** Upload an image to the object storage and record it. Attach it to a notice through `updateArtwork`. */
export const uploadArtworkImage = createServerFn({ method: 'POST' })
  .middleware([dashboardAccessMiddleware])
  .validator(ImageUploadSchema)
  .handler(async ({ data: formData }) => {
    const { file } = readImageUpload(formData);
    const upload = await uploadPublicImage('artworks', file);
    const dimensions = imageDimensions(new Uint8Array(await file.arrayBuffer()));
    const image = await prisma.image.create({
      data: { url: upload.url, size: file.size, mimeType: file.type, ...dimensions },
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
