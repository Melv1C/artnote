import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '@/generated/prisma/client';

export const createPrismaClient = (url: string) =>
  new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
