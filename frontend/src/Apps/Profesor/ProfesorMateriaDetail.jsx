import { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { actividadService, comisionService, materialService } from '../../Services/api';
import { useAuth } from '../../Contexts/AuthContext';
import { MaterialFilters } from '../../features/materials/components/MaterialFilters';
import { MaterialGrid } from '../../features/materials/components/MaterialGrid';
import { useMaterialFilters } from '../../features/materials/hooks/useMaterialFilters';
import { materialsQueryKeys, useMaterials } from '../../features/materials/hooks/useMaterials';
import '../../styles/custom-theme.css';

const PAGE_SIZE = 12;

const formatDate = (date) => new Date(date).toLocaleString('es-AR', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export const ProfesorMateriaDetail = () => {
  const { id: comisionId, materiaId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [alert, setAlert] = useState(null);
  const {
    filters,
    debouncedFilters,
    page,
    setPage,
    setFilter,
    clearFilters,
    hasActiveFilters,
  } = useMaterialFilters({ query: '', tipo: '' });

  const comisionQuery = useQuery({
    queryKey: ['comisiones', 'detail', comisionId],
    queryFn: async () => {
      const response = await comisionService.getById(comisionId);
      return response.data?.data || response.data;
    },
    enabled: Boolean(comisionId),
    staleTime: 5 * 60 * 1000,
  });

  const selectedComisionMateria = useMemo(() => (
    comisionQuery.data?.materias?.find((cm) =>
      String(cm.materia?.id) === String(materiaId) && String(cm.profesor?.id) === String(user?.id)
    )
  ), [comisionQuery.data, materiaId, user?.id]);

  const materialesQuery = useMaterials({
    scope: 'teacher',
    filters: { ...debouncedFilters, comisionId, materiaId },
    page,
    limit: PAGE_SIZE,
    enabled: Boolean(comisionId && materiaId),
  });

  const actividadesQuery = useQuery({
    queryKey: ['actividades', 'profesor', comisionId, materiaId],
    queryFn: async () => {
      const response = await actividadService.getForProfesor({ comisionId, materiaId, limit: 100 });
      return response.data?.data || [];
    },
    enabled: Boolean(comisionId && materiaId),
  });

  const showAlert = (text, type = 'success') => {
    setAlert({ text, type });
    setTimeout(() => setAlert(null), 3000);
  };

  const handleDeleteMaterial = async () => {
    if (!deleteTarget) return;

    try {
      await materialService.delete(deleteTarget.id);
      setDeleteTarget(null);
      showAlert('Material eliminado');
      await queryClient.invalidateQueries({ queryKey: materialsQueryKeys.all });
    } catch {
      showAlert('Error al eliminar', 'danger');
    }
  };

  const getComisionMateriaId = () => selectedComisionMateria?.id;

  if (comisionQuery.isLoading || !user) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="spinner-border text-success"><span className="visually-hidden">Cargando...</span></div>
      </div>
    );
  }

  if (!comisionQuery.data || !selectedComisionMateria?.materia) {
    return (
      <div className="container py-5 text-center">
        <h4>Comision o materia no encontrada</h4>
        <button className="btn btn-primary mt-3" onClick={() => navigate('/profesor/comisiones')}>
          Volver a Mis Comisiones
        </button>
      </div>
    );
  }

  const comision = comisionQuery.data;
  const materia = selectedComisionMateria.materia;
  const actividades = actividadesQuery.data || [];

  return (
    <div className="container py-4">
      <div className="d-flex align-items-center mb-4 gap-3 flex-wrap">
        <button className="btn btn-outline-primary" onClick={() => navigate(`/profesor/comision/${comisionId}`)}>
          <i className="bi bi-arrow-left" />
        </button>
        <div className="flex-grow-1">
          <h1 className="h3 fw-bold text-primary-edu mb-1">{comision.nombre} - {materia.nombre}</h1>
          <p className="text-muted mb-0">{comision.anio} anio {comision.turno ? `- ${comision.turno}` : ''}</p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <button
            className="btn btn-outline-primary"
            onClick={() => navigate(`/profesor/comision/${comisionId}/materia/${materiaId}/actividades/nueva`, { state: { comisionMateriaId: getComisionMateriaId() } })}
          >
            <i className="bi bi-clipboard-plus me-2" />Nueva actividad
          </button>
          <button className="btn btn-primary" onClick={() => navigate('/profesor/subir', { state: { comisionMateriaId: getComisionMateriaId() } })}>
            <i className="bi bi-cloud-upload me-2" />Subir material
          </button>
        </div>
      </div>

      {alert && (
        <div className={`alert alert-${alert.type} alert-dismissible fade show`}>
          {alert.text}
          <button type="button" className="btn-close" onClick={() => setAlert(null)} />
        </div>
      )}

      {(materialesQuery.error || actividadesQuery.error || comisionQuery.error) && (
        <div className="alert alert-danger">
          Error al cargar la informacion de la materia
        </div>
      )}

      <div className="card-edu p-4 mb-4">
        <div className="row text-center">
          <div className="col-md-3">
            <small className="text-muted d-block mb-1">Comision</small>
            <strong className="fs-5">{comision.nombre}</strong>
          </div>
          <div className="col-md-3">
            <small className="text-muted d-block mb-1">Materia</small>
            <strong className="fs-5">{materia.nombre}</strong>
          </div>
          <div className="col-md-3">
            <small className="text-muted d-block mb-1">Materiales</small>
            <strong className="fs-5">{materialesQuery.pagination.total}</strong>
          </div>
          <div className="col-md-3">
            <small className="text-muted d-block mb-1">Actividades</small>
            <strong className="fs-5">{actividades.length}</strong>
          </div>
        </div>
      </div>

      <div className="d-flex justify-content-between align-items-center mb-3">
        <h5 className="fw-semibold mb-0">
          <i className="bi bi-clipboard-check me-2" />Actividades
        </h5>
        <button
          className="btn btn-sm btn-outline-primary"
          onClick={() => navigate(`/profesor/comision/${comisionId}/materia/${materiaId}/actividades/nueva`, { state: { comisionMateriaId: getComisionMateriaId() } })}
        >
          <i className="bi bi-plus-lg me-1" />Crear
        </button>
      </div>

      {actividadesQuery.isLoading ? (
        <div className="text-center py-4">
          <div className="spinner-border text-success"><span className="visually-hidden">Cargando...</span></div>
        </div>
      ) : actividades.length === 0 ? (
        <div className="card-edu p-4 text-center mb-4">
          <i className="bi bi-clipboard" style={{ fontSize: '3rem', color: 'var(--border-color)' }} />
          <h5 className="mt-3">Sin actividades</h5>
          <p className="text-muted mb-0">Crea una actividad para esta materia y comision.</p>
        </div>
      ) : (
        <div className="row g-3 mb-4">
          {actividades.map((actividad) => (
            <div key={actividad.id} className="col-md-6 col-lg-4">
              <div className="card-edu h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <span className={`badge ${actividad.vencida ? 'bg-secondary' : 'bg-success'}`}>
                      {actividad.vencida ? 'Vencida' : 'Disponible'}
                    </span>
                    <small className="text-muted">{actividad.totalPreguntas} preguntas</small>
                  </div>
                  <h6 className="material-title">{actividad.titulo}</h6>
                  {actividad.descripcion && (
                    <p
                      className="text-muted small mb-2"
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                      }}
                    >
                      {actividad.descripcion}
                    </p>
                  )}
                  <p className="small text-muted mb-1">
                    <i className="bi bi-calendar-event me-1" />Limite: {formatDate(actividad.fechaLimite)}
                  </p>
                  <p className="small text-muted mb-0">
                    <i className="bi bi-people me-1" />{actividad.totalEntregas} entregas
                  </p>
                </div>
                <div className="card-footer bg-transparent border-top">
                  <button
                    className="btn btn-sm btn-outline-primary w-100"
                    onClick={() => navigate(`/profesor/actividades/${actividad.id}`)}
                  >
                    <i className="bi bi-eye me-1" />Ver actividad
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <MaterialFilters
        filters={filters}
        onFilterChange={setFilter}
        onClear={clearFilters}
        hasActiveFilters={hasActiveFilters}
        searchPlaceholder="Buscar en materiales..."
      />

      <div className="d-flex justify-content-between align-items-center mb-3">
        <h5 className="mb-0 fw-semibold">Materiales</h5>
        <span className="text-muted small">{materialesQuery.pagination.total} materiales</span>
      </div>

      <MaterialGrid
        materials={materialesQuery.materials}
        isLoading={materialesQuery.isLoading}
        isFetching={materialesQuery.isFetching}
        pagination={materialesQuery.pagination}
        page={page}
        onPageChange={setPage}
        mode="teacher"
        showMateria={false}
        showComision={false}
        showProfesor={false}
        emptyTitle="No hay materiales"
        emptyDescription="Subi material para esta materia y comision."
        onEdit={(material) => navigate(`/profesor/editar/${material.id}`)}
        onDelete={setDeleteTarget}
      />

      {deleteTarget && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Eliminar Material</h5>
                <button type="button" className="btn-close" onClick={() => setDeleteTarget(null)} />
              </div>
              <div className="modal-body">
                <p>Estas seguro de que queres eliminar este material? Esta accion no se puede deshacer.</p>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setDeleteTarget(null)}>Cancelar</button>
                <button className="btn btn-danger" onClick={handleDeleteMaterial}>Eliminar</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfesorMateriaDetail;
