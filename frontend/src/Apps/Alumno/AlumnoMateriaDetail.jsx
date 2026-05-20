import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { actividadService, materialService } from '../../Services/api';
import '../../styles/custom-theme.css';

const TIPOS_MATERIAL = [
  { value: '', label: 'Todos los tipos' },
  { value: 'PARCIAL', label: 'Parcial' },
  { value: 'PARCIAL_RESUELTO', label: 'Parcial Resuelto' },
  { value: 'FINAL', label: 'Final' },
  { value: 'FINAL_RESUELTO', label: 'Final Resuelto' },
  { value: 'PRACTICA', label: 'Práctica' },
  { value: 'PRACTICA_RESUELTA', label: 'Práctica Resuelta' },
  { value: 'APUNTE', label: 'Apunte' },
  { value: 'RESUMEN', label: 'Resumen' },
  { value: 'GUIA', label: 'Guía' },
  { value: 'VIDEO', label: 'Video' },
  { value: 'PRESENTACION', label: 'Presentación' },
  { value: 'OTRO', label: 'Otro' },
];

function getTipoBadgeClass(tipo) {
  const map = {
    PARCIAL: 'badge-tipo-parcial', PARCIAL_RESUELTO: 'badge-tipo-parcial',
    FINAL: 'badge-tipo-final', FINAL_RESUELTO: 'badge-tipo-final',
    PRACTICA: 'badge-tipo-practica', PRACTICA_RESUELTA: 'badge-tipo-practica',
    APUNTE: 'badge-tipo-apunte', RESUMEN: 'badge-tipo-resumen',
    GUIA: 'badge-tipo-guia', VIDEO: 'badge-tipo-video',
    PRESENTACION: 'badge-tipo-presentacion', OTRO: 'badge-tipo-otro',
  };
  return map[tipo] || 'badge-tipo-otro';
}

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
  const [materiales, setMateriales] = useState([]);
  const [actividades, setActividades] = useState([]);
  const [materiaNombre, setMateriaNombre] = useState('');
  const [loading, setLoading] = useState(true);
  const [actividadesLoading, setActividadesLoading] = useState(false);
  const [filters, setFilters] = useState({ tipo: '', query: '' });
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    loadMateriales();
  }, [materiaId, filters, page]);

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

  const loadMateriales = async () => {
    try {
      setLoading(true);
      const params = { page, limit: 12, materiaId };
      if (filters.query) params.query = filters.query;
      if (filters.tipo) params.tipo = filters.tipo;

      const res = await materialService.getForAlumno(params);
      const data = res.data;
      setMateriales(data?.data || []);
      setPagination({ totalPages: data?.totalPages || 1, total: data?.total || 0 });

      // Extraer nombre de materia del primer material si existe
      if (data?.data && data.data.length > 0 && data.data[0].materiaNombre) {
        setMateriaNombre(data.data[0].materiaNombre);
      }
    } catch (error) {
      console.error('Error cargando materiales:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPage(1);
  };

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
    } catch { /* user cancelled */ }
  };

  if (loading && materiales.length === 0) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="spinner-border text-success"><span className="visually-hidden">Cargando...</span></div>
      </div>
    );
  }

  return (
    <div className="container py-4">
      {/* Header */}
      <div className="d-flex align-items-center mb-4">
        <button className="btn btn-outline-primary me-3" onClick={() => navigate('/alumno/dashboard')}>
          <i className="bi bi-arrow-left"></i>
        </button>
        <div className="flex-grow-1">
          <h1 className="h3 fw-bold text-primary-edu mb-0">
            <i className="bi bi-book me-2"></i>{materiaNombre || 'Materia'}
          </h1>
          <p className="text-muted mb-0">Materiales y actividades de la materia</p>
        </div>
      </div>

      {alert && (
        <div className={`alert alert-${alert.type} alert-dismissible fade show`}>
          {alert.text}
          <button type="button" className="btn-close" onClick={() => setAlert(null)}></button>
        </div>
      )}

      {/* Filters */}
      <div className="card-edu p-3 mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-md-6">
            <div className="search-bar">
              <i className="bi bi-search search-icon"></i>
              <input
                type="text"
                className="form-control"
                placeholder="Buscar materiales..."
                value={filters.query}
                onChange={(e) => handleFilterChange('query', e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-4">
            <select
              className="form-select form-control-edu"
              value={filters.tipo}
              onChange={(e) => handleFilterChange('tipo', e.target.value)}
            >
              {TIPOS_MATERIAL.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <button
              className="btn btn-outline-primary w-100"
              onClick={() => { setFilters({ tipo: '', query: '' }); setPage(1); }}
            >
              Limpiar
            </button>
          </div>
        </div>
      </div>

      <div className="d-flex justify-content-between align-items-center mb-3">
        <h5 className="fw-semibold mb-0">
          <i className="bi bi-clipboard-check me-2"></i>Actividades
        </h5>
        <span className="text-muted small">{actividades.length} actividades</span>
      </div>

      {actividadesLoading ? (
        <div className="text-center py-4">
          <div className="spinner-border text-success"><span className="visually-hidden">Cargando...</span></div>
        </div>
      ) : actividades.length === 0 ? (
        <div className="card-edu p-4 text-center mb-4">
          <i className="bi bi-clipboard" style={{ fontSize: '3rem', color: 'var(--border-color)' }}></i>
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
                      <p className="text-muted small mb-2" style={{
                        overflow: 'hidden', textOverflow: 'ellipsis',
                        display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical'
                      }}>
                        {actividad.descripcion}
                      </p>
                    )}
                    <p className="small text-muted mb-1">
                      <i className="bi bi-calendar-event me-1"></i>Limite: {formatDate(actividad.fechaLimite)}
                    </p>
                    {actividad.entrega && (
                      <p className="small text-muted mb-0">
                        <i className="bi bi-award me-1"></i>Nota: {actividad.entrega.nota}/100
                      </p>
                    )}
                  </div>
                  <div className="card-footer bg-transparent border-top">
                    <button
                      className={`btn btn-sm w-100 ${actividad.estado === 'pendiente' ? 'btn-primary' : 'btn-outline-primary'}`}
                      onClick={() => navigate(`/alumno/actividades/${actividad.id}`)}
                    >
                      <i className={`bi ${actividad.estado === 'pendiente' ? 'bi-pencil-square' : 'bi-eye'} me-1`}></i>
                      {actividad.estado === 'pendiente' ? 'Resolver' : 'Ver actividad'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Results count */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <span className="text-muted small">{pagination.total} materiales encontrados</span>
      </div>

      {/* Materials Grid */}
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-success"><span className="visually-hidden">Cargando...</span></div>
        </div>
      ) : materiales.length === 0 ? (
        <div className="text-center py-5">
          <i className="bi bi-folder2-open" style={{ fontSize: '4rem', color: 'var(--border-color)' }}></i>
          <h4 className="mt-3">No se encontraron materiales</h4>
          <p className="text-muted">El profesor aún no subió materiales a esta materia</p>
        </div>
      ) : (
        <>
          <div className="row g-3">
            {materiales.map(material => (
              <div key={material.id} className="col-md-6 col-lg-4">
                <div className="card-edu material-card h-100">
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <span className={`badge-tipo ${getTipoBadgeClass(material.tipo)}`}>
                        {material.tipo?.replace('_', ' ')}
                      </span>
                      <small className="text-muted">
                        {material.fecha ? new Date(material.fecha).toLocaleDateString('es-AR') : ''}
                      </small>
                    </div>
                    <h6 className="material-title">{material.titulo}</h6>
                    {material.descripcion && (
                      <p className="text-muted small mb-2" style={{
                        overflow: 'hidden', textOverflow: 'ellipsis',
                        display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical'
                      }}>
                        {material.descripcion}
                      </p>
                    )}
                    <p className="small text-muted mb-0">
                      <i className="bi bi-person me-1"></i>{material.profesorNombre}
                    </p>
                  </div>
                  <div className="card-footer bg-transparent border-top d-flex gap-2">
                    {material.archivo && (
                      <button type="button"
                         onClick={() => navigate(`/materiales/${material.id}`)}
                         className="btn btn-sm btn-primary flex-grow-1">
                        <i className="bi bi-eye me-1"></i>Ver
                      </button>
                    )}
                    <button className="btn btn-sm btn-outline-secondary"
                            onClick={() => handleShare(material)} title="Compartir">
                      <i className="bi bi-share"></i>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <nav className="mt-4">
              <ul className="pagination justify-content-center">
                <li className={`page-item ${page === 1 ? 'disabled' : ''}`}>
                  <button className="page-link" onClick={() => setPage(p => p - 1)}>Anterior</button>
                </li>
                {[...Array(pagination.totalPages)].map((_, i) => (
                  <li key={i} className={`page-item ${page === i + 1 ? 'active' : ''}`}>
                    <button className="page-link" onClick={() => setPage(i + 1)}>{i + 1}</button>
                  </li>
                ))}
                <li className={`page-item ${page === pagination.totalPages ? 'disabled' : ''}`}>
                  <button className="page-link" onClick={() => setPage(p => p + 1)}>Siguiente</button>
                </li>
              </ul>
            </nav>
          )}
        </>
      )}
    </div>
  );
};

export default AlumnoMateriaDetail;
