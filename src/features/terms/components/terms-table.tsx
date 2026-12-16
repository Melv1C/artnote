import { PagedTable } from '@/components/data-table/paged-table';
import { SearchInput } from '@/components/data-table/search-input';
import { useTableFilters } from '@/components/data-table/use-table-filters';
import { useTerms } from '@/features/terms/hooks/use-terms';

import { columns } from './terms-table-columns';

export function TermsTable() {
  const { page, setPage, filters, debounced, setFilter } = useTableFilters({ search: '' });
  const { data, isLoading, isError } = useTerms({ page, search: debounced.search || undefined });

  return (
    <div className="space-y-4">
      <SearchInput
        label="Rechercher un terme"
        value={filters.search}
        onChange={value => setFilter('search', value)}
      />

      <PagedTable
        columns={columns}
        label="Termes"
        rows={data?.terms ?? []}
        page={data?.pagination}
        onPageChange={setPage}
        isLoading={isLoading}
        isError={isError}
        messages={{ empty: 'Aucun terme trouvé.', error: 'Erreur lors du chargement des termes' }}
      />
    </div>
  );
}
