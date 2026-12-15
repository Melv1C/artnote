import type { UserRole } from '../../src/schemas/enums';

export const SEED_PASSWORD = 'artnote-dev-password';

// One account per kind of user QA needs. Staging has the same accounts with other passwords
// (AGENTS.md, Environments and QA).
export const seedUsers = {
  admin: {
    id: 'seed-user-admin',
    email: 'admin@example.com',
    name: 'Admin ArtNote',
    role: 'admin',
  },
  // A second writer: the seed notices belong to the first, so this one sees none of them
  writer: {
    id: 'seed-user-writer',
    email: 'writer@example.com',
    name: 'Rédactrice ArtNote',
    role: 'admin',
  },
  user: {
    id: 'seed-user-reader',
    email: 'user@example.com',
    name: 'Lecteur ArtNote',
    role: 'user',
  },
  banned: {
    id: 'seed-user-banned',
    email: 'banned@example.com',
    name: 'Compte suspendu',
    role: 'user',
    banned: true,
    banReason: 'Compte de test suspendu',
  },
} as const satisfies Record<string, { role: UserRole; [field: string]: unknown }>;
