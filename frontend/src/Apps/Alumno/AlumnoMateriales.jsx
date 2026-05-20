import { useState } from 'react';
import { MaterialFilters } from '../../features/materials/components/MaterialFilters';
import { MaterialGrid } from '../../features/materials/components/MaterialGrid';
import { useMaterialFilters } from '../../features/materials/hooks/useMaterialFilters';
import { useMaterials } from '../../features/materials/hooks/useMaterials';
import '../../styles/custom-theme.css';

const PAGE_SIZE = 12;

export const AlumnoMateriales = () => {
  const [alert, setAlert] = useState(null);
  const {
    filters,
    debouncedFilters,
    page,
    setPage,
    setFilter,
    clearFilters,
    hasActiveFilters,
  } = useMaterialFilters({ tipo: '', query: '' });

  const materialesQuery = useMaterials({
    scope: 'student',
    filters: debouncedFilters,
    page,
    limit: PAGE_SIZE,
  });

  const showAlert = (text, type = 'success') => {
    setAlert({ text, type });
    setTimeout(() => setAlert(null), 3000);
  };

  const handleShare = async (material) => {
    const url = `${window.location.origin}/materiales/${material.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: material.titulo, url });
      } else {
        await navigator.clipboard.writeText(url);
        showAlert('Enlace copiado al portapapeles');
      }
    } catch {
      // El usuario cancelo el share nativo.
    }
  };

  return (
    <div className="container py-4">
      <div className="mb-4">
        <h1 className="h3 fw-bold text-primary-edu">
          <i className="bi bi-folder me-2" />Materiales
        </h1>
        <p className="text-muted">Explora los materiales de tu comision</p>
      </div>

      {alert && (
        <div className={`alert alert-${alert.type} alert-dismissible fade show`}>
          {alert.text}
          <button type="button" className="btn-close" onClick={() => setAlert(null)} />
        </div>
      )}

      {materialesQuery.error && (
        <div className="alert alert-danger">
          {materialesQuery.error.response?.data?.message || 'Error al cargar materiales'}
        </div>
      )}

      <MaterialFilters
        filters={filters}
        onFilterChange={setFilter}
        onClear={clearFilters}
        hasActiveFilters={hasActiveFilters}
      />

      <div className="d-flex justify-content-between align-items-center mb-3">
        <span className="text-muted small">
          {materialesQuery.pagination.total} materiales encontrados
        </span>
      </div>

      <MaterialGrid
        materials={materialesQuery.materials}
        isLoading={materialesQuery.isLoading}
        isFetching={materialesQuery.isFetching}
        pagination={materialesQuery.pagination}
        page={page}
        onPageChange={setPage}
        mode="student"
        showMateria
        showProfesor
        emptyTitle="No se encontraron materiales"
        emptyDescription="El administrador te asignara a una comision para ver los materiales de tus profesores"
        onShare={handleShare}
      />
    </div>
  );
};

export default AlumnoMateriales;
