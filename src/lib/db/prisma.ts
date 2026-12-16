import '@tanstack/react-start/server-only';
import type { PrismaClient } from '@/generated/prisma/client';
import { env } from '@/lib/env/env';

import { createPrismaClient } from './client';

declare global {
  var prisma: PrismaClient | undefined;
}

export const prisma = globalThis.prisma ?? createPrismaClient(env.PRISMA_DATABASE_URL);

if (env.NODE_ENV !== 'production') {
  globalThis.prisma = prisma;
}
