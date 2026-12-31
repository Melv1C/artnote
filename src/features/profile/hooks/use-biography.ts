import { useQuery } from '@tanstack/react-query';

import { fetchOwnBiography } from '@/features/profile/actions/profile-queries';
import type { User } from '@/schemas/user/user';

/** The signed-in user's biography to read, rendered by the server each time `bio` changes. */
export function useBiography({ id, bio }: Pick<User, 'id' | 'bio'>) {
  return useQuery({
    queryKey: ['profile', 'biography', id, bio],
    queryFn: async () => fetchOwnBiography(),
  });
}
