import type { Column } from '@tanstack/react-table';
import { ArrowUpDown } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { User } from '@/schemas/user/user';

import type { Features } from './users-table';

export function SortableHeader({
  column,
  label,
}: {
  column: Column<Features, User>;
  label: string;
}) {
  return (
    <Button
      variant="ghost-muted"
      size="xs"
      className="-ml-3"
      onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
    >
      {label}
      <ArrowUpDown className="size-3.5" />
    </Button>
  );
}
