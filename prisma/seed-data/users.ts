import type { UserRole } from '../../src/schemas/enums';

export const SEED_PASSWORD = 'artnote-dev-password';

export const seedUsers = {
  admin: {
    id: 'seed-user-admin',
    email: 'admin@example.com',
    name: 'Admin ArtNote',
    role: 'admin',
  },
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
