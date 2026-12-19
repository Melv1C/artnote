import { z } from '@/lib/zod';

export const ExhibitionStatusSchema = z.enum(['DRAFT', 'PUBLISHED']);

export type ExhibitionStatus = z.infer<typeof ExhibitionStatusSchema>;
