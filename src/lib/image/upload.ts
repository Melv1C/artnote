import '@tanstack/react-start/server-only';
import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { randomUUID } from 'node:crypto';
import { env } from '@/lib/env/env';
import { imageHeader } from '@/lib/image/header';
import { imageKey } from '@/lib/image/key';
import { z } from '@/lib/zod';
import {
  IMAGE_FORMAT_NAMES,
  IMAGE_FORMATS,
  MAX_IMAGE_BYTES,
  MAX_IMAGE_MEGABYTES,
} from '@/schemas/image/limits';

const ImageUploadSchema = z.object({
  file: z
    .instanceof(File, { message: 'Aucun fichier fourni' })
    .refine(file => file.size > 0, { message: 'Le fichier est vide' })
    .refine(file => file.size <= MAX_IMAGE_BYTES, {
      message: `Le fichier est trop volumineux (max ${MAX_IMAGE_MEGABYTES} Mo)`,
    }),
});

/** Read the uploaded image. Its format comes from its bytes: the browser's MIME type is not trusted. */
export async function readImageUpload(formData: FormData) {
  const result = ImageUploadSchema.safeParse({
    file: formData.get('file'),
  });
  if (!result.success) throw new Error(result.error.issues[0]?.message ?? 'Image invalide');
  const bytes = new Uint8Array(await result.data.file.arrayBuffer());
  const header = imageHeader(bytes);
  if (!header) throw new Error(`Formats acceptés : ${IMAGE_FORMAT_NAMES}`);
  return { bytes, size: bytes.byteLength, ...header };
}

type ImageUpload = Awaited<ReturnType<typeof readImageUpload>>;

const { storage } = env;

// MinIO serves buckets by path (`<endpoint>/<bucket>/<key>`), not as subdomains
const s3 =
  storage &&
  new S3Client({
    endpoint: storage.endpoint,
    region: 'us-east-1',
    forcePathStyle: true,
    credentials: { accessKeyId: storage.accessKeyId, secretAccessKey: storage.secretAccessKey },
  });

/**
 * Upload to the object storage (MinIO) as `<prefix><random>.<ext>`; the client's file name is
 * not used. The bucket is publicly readable, so the returned URL is a plain link.
 */
export async function uploadPublicImage(prefix: string, image: ImageUpload) {
  if (!storage || !s3) throw new Error("Le stockage des images n'est pas configuré");
  const extension = IMAGE_FORMATS[image.mimeType]?.extensions[0] ?? '.img';
  const key = `${prefix}${randomUUID()}${extension}`;
  await s3.send(
    new PutObjectCommand({
      Bucket: storage.bucket,
      Key: key,
      Body: image.bytes,
      ContentType: image.mimeType,
      // Keys are random and never rewritten
      CacheControl: 'public, max-age=31536000, immutable',
    }),
  );
  return { url: `${storage.publicUrl}/${key}` };
}

/**
 * Delete an image this app uploaded with a key starting with `prefix`; any other URL is left
 * alone. A failure is logged, not thrown: the caller's change has already succeeded. Returns
 * false only when the deletion failed.
 */
export async function deletePublicImage(prefix: string, url: string | null) {
  const key = storage && imageKey(url, storage.publicUrl, prefix);
  if (!key || !s3) return true;
  try {
    await s3.send(new DeleteObjectCommand({ Bucket: storage.bucket, Key: key }));
    return true;
  } catch (error) {
    console.error(`Failed to delete the image ${key}`, error);
    return false;
  }
}
