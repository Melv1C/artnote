import {
  flexRender,
  type CellData,
  type Column,
  type RowData,
  type Table as TanStackTable,
  type TableFeatures,
} from '@tanstack/react-table';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  type ColumnLayout,
} from '@/components/ui/table';
import { skeletonKeys } from '@/lib/skeleton-keys';
import { plural } from '@/lib/text/plural';

declare module '@tanstack/react-table' {
  interface ColumnMeta<
    TFeatures extends TableFeatures,
    TData extends RowData,
    TValue extends CellData = CellData,
  > {
    /** Where the column's header and cells show and how they lay out */
    layout?: ColumnLayout;
  }
}

const isColumnLayout = (value: unknown): value is ColumnLayout =>
  typeof value === 'object' && value !== null;

function columnLayout<TFeatures extends TableFeatures, TRow extends RowData>(
  column: Column<TFeatures, TRow>,
) {
  const { meta } = column.columnDef;

  return meta && 'layout' in meta && isColumnLayout(meta.layout) ? meta.layout : undefined;
}

interface TableViewProps<TFeatures extends TableFeatures, TRow extends RowData> {
  table: TanStackTable<TFeatures, TRow>;
  /** The table's accessible name, such as "Artistes" */
  label: string;
  isLoading: boolean;
  isError: boolean;
  messages: { empty: string; error: string };
}

/** A dashboard table's rows, or its loading, empty or error state. */
export function TableView<TFeatures extends TableFeatures, TRow extends RowData>({
  table,
  label,
  isLoading,
  isError,
  messages,
}: TableViewProps<TFeatures, TRow>) {
  const columns = table.getAllLeafColumns();

  if (isError) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-destructive/30 bg-destructive/5 px-6 py-10 text-center text-sm"
      >
        <p className="font-medium text-destructive">{messages.error}</p>
        <p className="mt-1 text-muted-foreground">Rechargez la page dans un instant.</p>
      </div>
    );
  }

  return (
    <div
      className="@container overflow-hidden rounded-xl border bg-card shadow-xs"
      aria-busy={isLoading}
    >
      <Table aria-label={label}>
        <TableHeader>
          {table.getHeaderGroups().map(headerGroup => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map(header => (
                <TableHead
                  key={header.id}
                  layout={columnLayout(header.column)}
                  className="h-10 px-4"
                >
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {isLoading &&
            skeletonKeys(5).map(key => (
              <TableRow key={key} interactive={false}>
                {columns.map(column => (
                  <TableCell key={column.id} layout={columnLayout(column)} className="h-14 px-4">
                    <Skeleton className="h-4 w-3/4" />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          {!isLoading &&
            table.getRowModel().rows.map(row => (
              <TableRow key={row.id}>
                {row.getAllCells().map(cell => (
                  <TableCell key={cell.id} layout={columnLayout(cell.column)} className="h-14 px-4">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          {!isLoading && table.getRowModel().rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-32 text-center">
                <span className="text-muted-foreground">{messages.empty}</span>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}

/**
 * "Page 2 sur 5 · 112 au total" (or "· 112 comptes sur 250" for a part of the rows) and, when
 * there is more than one page, Précédent and Suivant. Page 1 of 1 shows only the count.
 */
export function TablePager({
  page,
  pageCount,
  totalCount,
  outOf,
  onPageChange,
}: {
  /** 1-based */
  page: number;
  pageCount: number;
  totalCount: number;
  /** The rows there are in all, named by `noun`, when the table shows only some of them */
  outOf?: { count: number; noun: string };
  onPageChange: (page: number) => void;
}) {
  const count =
    outOf && outOf.count !== totalCount
      ? `${plural(totalCount, outOf.noun)} sur ${outOf.count}`
      : `${totalCount} au total`;

  const paged = pageCount > 1 || page > 1;

  return (
    <div className="flex items-center justify-end gap-2">
      <div className="flex-1 text-sm text-muted-foreground tabular-nums">
        {totalCount > 0 && (paged ? `Page ${page} sur ${pageCount} · ${count}` : count)}
      </div>
      {paged && (
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
          >
            Précédent
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= pageCount}
          >
            Suivant
          </Button>
        </div>
      )}
    </div>
  );
}
