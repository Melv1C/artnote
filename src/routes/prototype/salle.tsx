// PROTOTYPE, throwaway: see features/exhibitions/components/prototype-salle/salle-libre.tsx
import { createFileRoute } from '@tanstack/react-router';

import { SalleLibre } from '@/features/exhibitions/components/prototype-salle/salle-libre';
import { z } from '@/lib/zod';

export const Route = createFileRoute('/prototype/salle')({
  validateSearch: z.object({
    variant: z.enum(['A', 'B', 'C']).catch('A').default('A'),
    times: z.number().int().min(1).max(8).catch(1).default(1),
  }),
  ssr: false,
  component: SallePage,
});

function SallePage() {
  return <SalleLibre {...Route.useSearch()} />;
}
