import { useCallback, useMemo, useRef, useState } from 'react';
import { useDebouncedValue } from '../../../Hooks/useDebouncedValue';

export function useMaterialFilters(initialFilters = {}, options = {}) {
  const {
    debounceMs = 350,
    resetMateriaOnComisionChange = false,
    initialPage = 1,
  } = options;
  const initialFiltersRef = useRef({ query: '', tipo: '', ...initialFilters });
  const [filters, setFilters] = useState(initialFiltersRef.current);
  const [page, setPage] = useState(initialPage);
  const debouncedQuery = useDebouncedValue(filters.query.trim(), debounceMs);

  const setFilter = useCallback((key, value) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (resetMateriaOnComisionChange && key === 'comisionId') {
        next.materiaId = '';
      }
      return next;
    });
    setPage(1);
  }, [resetMateriaOnComisionChange]);

  const clearFilters = useCallback((nextFilters) => {
    setFilters(nextFilters || initialFiltersRef.current);
    setPage(1);
  }, []);

  const debouncedFilters = useMemo(
    () => ({ ...filters, query: debouncedQuery }),
    [filters, debouncedQuery]
  );

  const hasActiveFilters = useMemo(
    () => Object.values(filters).some((value) => String(value || '').trim() !== ''),
    [filters]
  );

  return {
    filters,
    debouncedFilters,
    debouncedQuery,
    page,
    setPage,
    setFilter,
    setFilters,
    clearFilters,
    hasActiveFilters,
  };
}
