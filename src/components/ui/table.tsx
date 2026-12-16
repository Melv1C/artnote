import * as React from 'react';

import { cn } from '@/lib/utils';

function Table({ className, ...props }: React.ComponentProps<'table'>) {
  return (
    <div data-slot="table-container" className="relative w-full overflow-x-auto">
      <table
        data-slot="table"
        className={cn('w-full caption-bottom text-sm', className)}
        {...props}
      />
    </div>
  );
}

function TableHeader({ className, ...props }: React.ComponentProps<'thead'>) {
  return (
    <thead
      data-slot="table-header"
      className={cn('bg-muted/40 [&_tr]:border-b [&_tr]:hover:bg-transparent', className)}
      {...props}
    />
  );
}

function TableBody({ className, ...props }: React.ComponentProps<'tbody'>) {
  return (
    <tbody
      data-slot="table-body"
      className={cn('[&_tr:last-child]:border-0', className)}
      {...props}
    />
  );
}

function TableFooter({ className, ...props }: React.ComponentProps<'tfoot'>) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn('bg-muted/50 border-t font-medium [&>tr]:last:border-b-0', className)}
      {...props}
    />
  );
}

function TableRow({
  className,
  interactive = true,
  ...props
}: React.ComponentProps<'tr'> & { interactive?: boolean }) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        'data-[state=selected]:bg-muted border-b transition-colors',
        interactive && 'hover:bg-muted/50',
        className,
      )}
      {...props}
    />
  );
}

const COLUMN_FROM = {
  lg: 'hidden @lg:table-cell',
  '2xl': 'hidden @2xl:table-cell',
  '3xl': 'hidden @3xl:table-cell',
  '4xl': 'hidden @4xl:table-cell',
  '5xl': 'hidden @5xl:table-cell',
};

/**
 * Where a column shows and how it lays out. `from: '2xl'` shows it once the table is 42rem wide:
 * container queries, since the sidebar takes part of the screen.
 */
type ColumnLayout = {
  from?: keyof typeof COLUMN_FROM;
  wrap?: boolean;
  actions?: boolean;
};

const columnLayoutClass = (layout?: ColumnLayout) =>
  cn(
    layout?.from && COLUMN_FROM[layout.from],
    layout?.wrap && 'whitespace-normal',
    layout?.actions && 'w-14 text-right',
  );

function TableHead({
  className,
  layout,
  ...props
}: React.ComponentProps<'th'> & { layout?: ColumnLayout }) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        'text-muted-foreground h-10 px-2 text-left align-middle text-xs font-medium whitespace-nowrap [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]',
        columnLayoutClass(layout),
        className,
      )}
      {...props}
    />
  );
}

function TableCell({
  className,
  layout,
  ...props
}: React.ComponentProps<'td'> & { layout?: ColumnLayout }) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        'p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]',
        columnLayoutClass(layout),
        className,
      )}
      {...props}
    />
  );
}

function TableCaption({ className, ...props }: React.ComponentProps<'caption'>) {
  return (
    <caption
      data-slot="table-caption"
      className={cn('text-muted-foreground mt-4 text-sm', className)}
      {...props}
    />
  );
}

export type { ColumnLayout };
export { Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption };
