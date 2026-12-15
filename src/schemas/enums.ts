import { z } from '@/lib/zod';

// Allowed values of the plain-string columns `User.role`, `Artwork.status` and `Place.type`
export const UserRoleSchema = z.enum(['admin', 'user']);

export const ArtworkStatusSchema = z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']);

export const PlaceTypeSchema = z.enum(['MUSEUM', 'CHURCH', 'PUBLIC_SPACE', 'OTHER']);

export type UserRole = z.infer<typeof UserRoleSchema>;

export type ArtworkStatus = z.infer<typeof ArtworkStatusSchema>;

export type PlaceType = z.infer<typeof PlaceTypeSchema>;
