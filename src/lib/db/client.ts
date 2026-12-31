import { Socket } from 'node:net';

import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '@/generated/prisma/client';

const LIMITS = { connectMs: 5000, queryMs: 15_000 };

// WARNING: after `query_timeout` alone, a transaction returns its hung connection to the pool
const openSocket = (silenceMs: number) => {
  const socket = new Socket();

  return socket.setTimeout(silenceMs, () => {
    socket.destroy(new Error('Database connection timeout'));
  });
};

/** A Prisma client whose queries fail when the database takes longer than `limits` to answer. */
export const createPrismaClient = (url: string, { connectMs, queryMs } = LIMITS) =>
  new PrismaClient({
    adapter: new PrismaPg({
      connectionString: url,
      connectionTimeoutMillis: connectMs,
      query_timeout: queryMs,
      stream: () => openSocket(queryMs),
    }),
  });
