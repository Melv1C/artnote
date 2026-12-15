import { Button } from '@/components/ui/button';
import type { User } from '@/schemas/user/user';
import type { Column } from '@tanstack/react-table';
import { ArrowUpDown } from 'lucide-react';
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
      variant="ghost"
      size="sm"
      className="-ml-3 h-8 text-xs font-medium text-muted-foreground"
      onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
    >
      {label}
      <ArrowUpDown className="size-3.5" />
    </Button>
  );
}
