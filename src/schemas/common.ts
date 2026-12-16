import { DASHBOARD_PAGE_SIZE, MAX_PAGE_SIZE } from '@/lib/db/pagination';
import { z } from '@/lib/zod';

/** A record id (cuid for app tables, Better Auth's id for users) as received from a client. */
export const IdSchema = z.string().trim().min(1).max(64);

/** Free-text search as received from a client. */
export const SearchTextSchema = z.string().trim().max(200);

/**
 * A web address an admin types, such as a place's website: http(s) only, so it is safe as a link's
 * `href` (no `javascript:`). Pages check stored addresses with it too, as older rows were not.
 */
export const WebLinkSchema = z.url({ protocol: /^https?$/u, message: 'URL invalide' });

const PaginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DASHBOARD_PAGE_SIZE),
});

/** A page of a dashboard list searched by its words. */
export const SearchPageSchema = PaginationSchema.extend({
  search: SearchTextSchema.optional(),
});

export const emptyToNull = (value: string | null | undefined) => value?.trim() || null;

/** A search param that is dropped when invalid, instead of failing the page. */
export function searchParam<T extends z.ZodType>(schema: T) {
  // oxlint-disable-next-line promise/prefer-await-to-then, promise/valid-params -- Zod's catch, not a promise's
  return schema.optional().catch(undefined);
}
