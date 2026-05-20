import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { actividadService } from '../../Services/api';
import { MaterialFilters } from '../../features/materials/components/MaterialFilters';
import { MaterialGrid } from '../../features/materials/components/MaterialGrid';
import { useMaterialFilters } from '../../features/materials/hooks/useMaterialFilters';
import { useMaterials } from '../../features/materials/hooks/useMaterials';
import '../../styles/custom-theme.css';

const PAGE_SIZE = 12;

const formatDate = (date) => new Date(date).toLocaleString('es-AR', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function getActividadBadge(estado) {
  if (estado === 'entregada') return { className: 'bg-primary', label: 'Entregada' };
  if (estado === 'vencida') return { className: 'bg-secondary', label: 'Vencida' };
  return { className: 'bg-warning text-dark', label: 'Pendiente' };
}

export const AlumnoMateriaDetail = () => {
  const { id: materiaId } = useParams();
  const navigate = useNavigate();
  const [actividades, setActividades] = useState([]);
  const [materiaNombre, setMateriaNombre] = useState('');
  const [actividadesLoading, setActividadesLoading] = useState(false);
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
    filters: { ...debouncedFilters, materiaId },
    page,
    limit: PAGE_SIZE,
    enabled: Boolean(materiaId),
  });

  useEffect(() => {
    const firstMaterial = materialesQuery.materials[0];
    if (firstMaterial?.materiaNombre) {
      setMateriaNombre((prev) => prev || firstMaterial.materiaNombre);
    }
  }, [materialesQuery.materials]);

  useEffect(() => {
    const loadActividades = async () => {
      try {
        setActividadesLoading(true);
        const res = await actividadService.getForAlumno({ materiaId, limit: 100 });
        const data = res.data;
        const items = data?.data || [];
        setActividades(items);

        if (items.length > 0 && items[0].materiaNombre) {
          setMateriaNombre((prev) => prev || items[0].materiaNombre);
        }
      } catch (error) {
        console.error('Error cargando actividades:', error);
      } finally {
        setActividadesLoading(false);
      }
    };

    loadActividades();
  }, [materiaId]);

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
      <div className="d-flex align-items-center mb-4">
        <button className="btn btn-outline-primary me-3" onClick={() => navigate('/alumno/dashboard')}>
          <i className="bi bi-arrow-left" />
        </button>
        <div className="flex-grow-1">
          <h1 className="h3 fw-bold text-primary-edu mb-0">
            <i className="bi bi-book me-2" />{materiaNombre || 'Materia'}
          </h1>
          <p className="text-muted mb-0">Materiales y actividades de la materia</p>
        </div>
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
        <h5 className="fw-semibold mb-0">
          <i className="bi bi-clipboard-check me-2" />Actividades
        </h5>
        <span className="text-muted small">{actividades.length} actividades</span>
      </div>

      {actividadesLoading ? (
        <div className="text-center py-4">
          <div className="spinner-border text-success"><span className="visually-hidden">Cargando...</span></div>
        </div>
      ) : actividades.length === 0 ? (
        <div className="card-edu p-4 text-center mb-4">
          <i className="bi bi-clipboard" style={{ fontSize: '3rem', color: 'var(--border-color)' }} />
          <h5 className="mt-3">Sin actividades</h5>
          <p className="text-muted mb-0">No hay actividades publicadas para esta materia.</p>
        </div>
      ) : (
        <div className="row g-3 mb-4">
          {actividades.map((actividad) => {
            const badge = getActividadBadge(actividad.estado);
            return (
              <div key={actividad.id} className="col-md-6 col-lg-4">
                <div className="card-edu h-100">
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <span className={`badge ${badge.className}`}>{badge.label}</span>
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
                    {actividad.entrega && (
                      <p className="small text-muted mb-0">
                        <i className="bi bi-award me-1" />Nota: {actividad.entrega.nota}/100
                      </p>
                    )}
                  </div>
                  <div className="card-footer bg-transparent border-top">
                    <button
                      className={`btn btn-sm w-100 ${actividad.estado === 'pendiente' ? 'btn-primary' : 'btn-outline-primary'}`}
                      onClick={() => navigate(`/alumno/actividades/${actividad.id}`)}
                    >
                      <i className={`bi ${actividad.estado === 'pendiente' ? 'bi-pencil-square' : 'bi-eye'} me-1`} />
                      {actividad.estado === 'pendiente' ? 'Resolver' : 'Ver actividad'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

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
        showMateria={false}
        showProfesor
        emptyTitle="No se encontraron materiales"
        emptyDescription="El profesor aun no subio materiales a esta materia"
        onShare={handleShare}
      />
    </div>
  );
};

export default AlumnoMateriaDetail;
