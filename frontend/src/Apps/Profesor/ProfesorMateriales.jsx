import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { materialService } from '../../Services/api';
import { MaterialFilters } from '../../features/materials/components/MaterialFilters';
import { MaterialGrid } from '../../features/materials/components/MaterialGrid';
import { useMaterialFilters } from '../../features/materials/hooks/useMaterialFilters';
import { useProfesorMaterialOptions } from '../../features/materials/hooks/useMaterialOptions';
import { materialsQueryKeys, useMaterials } from '../../features/materials/hooks/useMaterials';
import '../../styles/custom-theme.css';

const PAGE_SIZE = 12;

export const ProfesorMateriales = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [alert, setAlert] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ show: false, material: null });
  const {
    filters,
    debouncedFilters,
    page,
    setPage,
    setFilter,
    clearFilters,
    hasActiveFilters,
  } = useMaterialFilters(
    { comisionId: '', materiaId: '', tipo: '', query: '' },
    { resetMateriaOnComisionChange: true }
  );

  const optionsQuery = useProfesorMaterialOptions();
  const comisionMaterias = optionsQuery.data || [];
  const materialesQuery = useMaterials({
    scope: 'teacher',
    filters: debouncedFilters,
    page,
    limit: PAGE_SIZE,
  });

  const materias = useMemo(() => {
    const filtered = filters.comisionId
      ? comisionMaterias.filter((cm) => String(cm.comision?.id) === String(filters.comisionId))
      : comisionMaterias;

    return Array.from(new Map(filtered.map((cm) => [cm.materia?.id, cm.materia])).values()).filter(Boolean);
  }, [comisionMaterias, filters.comisionId]);

  const materiaOptions = useMemo(
    () => materias.map((materia) => ({ value: materia.id, label: materia.nombre })),
    [materias]
  );

  const comisionOptions = useMemo(
    () => Array.from(new Map(comisionMaterias.map((cm) => [cm.comision?.id, cm.comision])).values())
      .filter(Boolean)
      .map((comision) => ({ value: comision.id, label: comision.nombre })),
    [comisionMaterias]
  );

  const showAlert = (text, type = 'success') => {
    setAlert({ text, type });
    setTimeout(() => setAlert(null), 3000);
  };

  const handleDeleteMaterial = async () => {
    if (!deleteModal.material) return;

    try {
      await materialService.delete(deleteModal.material.id);
      setDeleteModal({ show: false, material: null });
      showAlert('Material eliminado');
      await queryClient.invalidateQueries({ queryKey: materialsQueryKeys.all });
    } catch {
      showAlert('Error al eliminar', 'danger');
    }
  };

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-4 gap-3 flex-wrap">
        <div>
          <h1 className="h3 fw-bold text-primary-edu">
            <i className="bi bi-folder me-2" />Mis Materiales
          </h1>
          <p className="text-muted">Gestiona los materiales que subiste</p>
        </div>
        <Link to="/profesor/subir" className="btn btn-primary">
          <i className="bi bi-cloud-upload me-2" />Subir Material
        </Link>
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
        materiaOptions={materiaOptions}
        comisionOptions={comisionOptions}
        showMateria
        showComision
      />

      <div className="d-flex justify-content-between align-items-center mb-3">
        <h5 className="mb-0 fw-semibold">Materiales</h5>
        <span className="text-muted small">{materialesQuery.pagination.total} materiales</span>
      </div>

      <MaterialGrid
        materials={materialesQuery.materials}
        isLoading={materialesQuery.isLoading}
        isFetching={materialesQuery.isFetching || optionsQuery.isFetching}
        pagination={materialesQuery.pagination}
        page={page}
        onPageChange={setPage}
        mode="teacher"
        showMateria
        showComision
        emptyTitle="No hay materiales"
        emptyDescription="Empeza subiendo tu primer material"
        emptyAction={(
          <Link to="/profesor/subir" className="btn btn-primary">
            <i className="bi bi-cloud-upload me-2" />Subir Material
          </Link>
        )}
        onEdit={(material) => navigate(`/profesor/editar/${material.id}`)}
        onDelete={(material) => setDeleteModal({ show: true, material })}
      />

      {deleteModal.show && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Eliminar Material</h5>
                <button type="button" className="btn-close" onClick={() => setDeleteModal({ show: false, material: null })} />
              </div>
              <div className="modal-body">
                <p>Estas seguro de que queres eliminar este material? Esta accion no se puede deshacer.</p>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setDeleteModal({ show: false, material: null })}>Cancelar</button>
                <button className="btn btn-danger" onClick={handleDeleteMaterial}>Eliminar</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfesorMateriales;
