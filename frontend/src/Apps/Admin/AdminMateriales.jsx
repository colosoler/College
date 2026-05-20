import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { materialService } from '../../Services/api';
import { Alert } from '../../Components/Alert';
import { DeleteConfirm } from '../../Components/DeleteConfirm';
import { MaterialFilters } from '../../features/materials/components/MaterialFilters';
import { MaterialTable } from '../../features/materials/components/MaterialTable';
import { useAdminMaterialOptions } from '../../features/materials/hooks/useMaterialOptions';
import { useMaterialFilters } from '../../features/materials/hooks/useMaterialFilters';
import { materialsQueryKeys, useMaterials } from '../../features/materials/hooks/useMaterials';
import '../../styles/admin-panel.css';

const PAGE_SIZE = 12;

export function AdminMateriales() {
  const queryClient = useQueryClient();
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteAlert, setDeleteAlert] = useState({ show: false, message: '', variant: 'success' });
  const {
    filters,
    debouncedFilters,
    page,
    setPage,
    setFilter,
    clearFilters,
    hasActiveFilters,
  } = useMaterialFilters({ query: '', materiaId: '', profesorId: '', comisionId: '', tipo: '' });

  const optionsQuery = useAdminMaterialOptions();
  const materialesQuery = useMaterials({
    scope: 'admin',
    filters: debouncedFilters,
    page,
    limit: PAGE_SIZE,
  });

  const options = optionsQuery.data || { materias: [], profesores: [], comisiones: [] };
  const materiaOptions = useMemo(() => options.materias.map((materia) => ({
    value: materia.id,
    label: materia.nombre,
    meta: materia.anio ? `${materia.anio} anio` : '',
  })), [options.materias]);

  const profesorOptions = useMemo(() => options.profesores.map((profesor) => ({
    value: profesor.id,
    label: `${profesor.name || ''} ${profesor.surname || ''}`.trim() || profesor.username || profesor.email,
    meta: profesor.email,
  })), [options.profesores]);

  const comisionOptions = useMemo(() => options.comisiones.map((comision) => ({
    value: comision.id,
    label: comision.nombre,
    meta: `${comision.anio ? `${comision.anio} anio` : ''}${comision.turno ? ` - ${comision.turno}` : ''}`.trim(),
  })), [options.comisiones]);

  const showDeleteAlert = (message, variant = 'success') => {
    setDeleteAlert({ show: true, message, variant });
  };

  const handleDeleteMaterial = async () => {
    if (!deleteTarget) return;

    try {
      await materialService.delete(deleteTarget.id);
      setDeleteTarget(null);
      showDeleteAlert('Material eliminado correctamente');
      await queryClient.invalidateQueries({ queryKey: materialsQueryKeys.all });
    } catch (err) {
      showDeleteAlert(err.response?.data?.message || 'Error al eliminar material', 'danger');
    }
  };

  return (
    <div className="container py-4">
      <Alert
        show={deleteAlert.show}
        message={deleteAlert.message}
        variant={deleteAlert.variant}
        onClose={() => setDeleteAlert((prev) => ({ ...prev, show: false }))}
      />

      <div className="d-flex align-items-start justify-content-between mb-4 gap-3">
        <div>
          <h2 className="mb-1">Materiales</h2>
          <p className="text-muted mb-0">Busca y revisa todos los materiales que se subieron en el sistema.</p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <Link to="/admin/dashboard" className="btn btn-outline-secondary">Panel</Link>
          <Link to="/admin/materias/listado" className="btn btn-outline-secondary">Materias</Link>
          <Link to="/admin/comisiones/listado" className="btn btn-outline-secondary">Comisiones</Link>
        </div>
      </div>

      {(materialesQuery.error || optionsQuery.error) && (
        <div className="alert alert-danger">
          {materialesQuery.error?.response?.data?.message || 'Error al cargar materiales'}
        </div>
      )}

      <MaterialFilters
        variant="admin"
        filters={filters}
        onFilterChange={setFilter}
        onClear={clearFilters}
        hasActiveFilters={hasActiveFilters}
        materiaOptions={materiaOptions}
        profesorOptions={profesorOptions}
        comisionOptions={comisionOptions}
        searchPlaceholder="Buscar por titulo o descripcion..."
      />

      <div className="card border-0 shadow-sm">
        <div className="admin-card-head d-flex align-items-center justify-content-between gap-3">
          <div>
            <h5 className="mb-0">Resultados</h5>
            <small className="text-muted">
              {materialesQuery.pagination.total} material(es) encontrados
              {optionsQuery.isFetching ? ' - actualizando filtros' : ''}
            </small>
          </div>
        </div>
        <div className="admin-card-body">
          <MaterialTable
            materials={materialesQuery.materials}
            isLoading={materialesQuery.isLoading}
            isFetching={materialesQuery.isFetching}
            pagination={materialesQuery.pagination}
            page={page}
            onPageChange={setPage}
            onDelete={setDeleteTarget}
          />
        </div>
      </div>

      <DeleteConfirm
        show={!!deleteTarget}
        onHide={() => setDeleteTarget(null)}
        onConfirm={handleDeleteMaterial}
        message="Estas seguro de eliminar este material?"
        materialTitle={deleteTarget?.titulo || deleteTarget?.nombre}
        confirmText="eliminacion"
        buttonTitle="Eliminar"
      />
    </div>
  );
}

export default AdminMateriales;
