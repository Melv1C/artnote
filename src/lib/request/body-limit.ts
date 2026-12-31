import { MAX_IMAGE_MEGABYTES } from '@/schemas/image/limits';

/** The largest request body the server reads: an image and the form around it. */
export const MAX_BODY_BYTES = (MAX_IMAGE_MEGABYTES + 1) * 1024 * 1024;
