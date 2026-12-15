import '@tanstack/react-start/server-only';
import type { PrismaClient } from '@/generated/prisma/client';
import { env } from './env';
import { createPrismaClient } from './prisma-client';

// The dev server reloads modules on each change: one client across reloads, not a pool each
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient;
};

export const prisma = globalForPrisma.prisma ?? createPrismaClient(env.PRISMA_DATABASE_URL);

if (env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
