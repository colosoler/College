import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { actividadService, materialService, comisionService } from '../../Services/api';
import { useAuth } from '../../Contexts/AuthContext';
import { useDebouncedValue } from '../../Hooks/useDebouncedValue';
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

export const ProfesorMateriaDetail = () => {
  const { id: comisionId, materiaId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [comision, setComision] = useState(null);
  const [materia, setMateria] = useState(null);
  const [materiales, setMateriales] = useState([]);
  const [actividades, setActividades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actividadesLoading, setActividadesLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });
  const [filters, setFilters] = useState({ query: '', tipo: '' });
  const debouncedQuery = useDebouncedValue(filters.query.trim(), 350);

  useEffect(() => {
    loadComision();
  }, [comisionId]);

  useEffect(() => {
    loadMateriales();
  }, [filters.tipo, debouncedQuery, page, comisionId, materiaId]);

  useEffect(() => {
    const loadActividades = async () => {
      try {
        setActividadesLoading(true);
        const res = await actividadService.getForProfesor({ comisionId, materiaId, limit: 100 });
        const data = res.data;
        setActividades(data?.data || []);
      } catch (error) {
        console.error('Error cargando actividades:', error);
      } finally {
        setActividadesLoading(false);
      }
    };

    loadActividades();
  }, [comisionId, materiaId]);

  const loadComision = async () => {
    try {
      setLoading(true);
      const res = await comisionService.getById(comisionId);
      const data = res.data?.data || res.data;
      setComision(data);
      const selectedMateria = data?.materias?.find((cm) =>
        String(cm.materia?.id) === String(materiaId) && String(cm.profesor?.id) === String(user?.id)
      );
      setMateria(selectedMateria?.materia || null);
    } catch (error) {
      console.error('Error cargando comisión:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMateriales = async () => {
    try {
      setLoading(true);
      const params = { page, limit: 12, comisionId, materiaId };
      if (debouncedQuery) params.query = debouncedQuery;
      if (filters.tipo) params.tipo = filters.tipo;

      const res = await materialService.getByProfesor(params);
      const data = res.data;
      setMateriales(data?.data || []);
      setPagination({ totalPages: data?.totalPages || 1, total: data?.total || 0 });
    } catch (error) {
      console.error('Error cargando materiales:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const getComisionMateriaId = () => {
    const cm = comision?.materias?.find((item) =>
      String(item.materia?.id) === String(materiaId) && String(item.profesor?.id) === String(user?.id)
    );
    return cm?.id;
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="spinner-border text-success"><span className="visually-hidden">Cargando...</span></div>
      </div>
    );
  }

  if (!comision || !materia) {
    return (
      <div className="container py-5 text-center">
        <h4>Comisión o materia no encontrada</h4>
        <button className="btn btn-primary mt-3" onClick={() => navigate('/profesor/comisiones')}>
          Volver a Mis Comisiones
        </button>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <div className="d-flex align-items-center mb-4">
        <button className="btn btn-outline-primary me-3" onClick={() => navigate(`/profesor/comision/${comisionId}`)}>
          <i className="bi bi-arrow-left"></i>
        </button>
        <div className="flex-grow-1">
          <h1 className="h3 fw-bold text-primary-edu mb-1">{comision.nombre} — {materia.nombre}</h1>
          <p className="text-muted mb-0">{comision.anio}° año {comision.turno ? `— ${comision.turno}` : ''}</p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <button
            className="btn btn-outline-primary"
            onClick={() => navigate(`/profesor/comision/${comisionId}/materia/${materiaId}/actividades/nueva`, { state: { comisionMateriaId: getComisionMateriaId() } })}
          >
            <i className="bi bi-clipboard-plus me-2"></i>Nueva actividad
          </button>
          <button className="btn btn-primary" onClick={() => navigate('/profesor/subir', { state: { comisionMateriaId: getComisionMateriaId() } })}>
            <i className="bi bi-cloud-upload me-2"></i>Subir material
          </button>
        </div>
      </div>

      <div className="card-edu p-4 mb-4">
        <div className="row text-center">
          <div className="col-md-3">
            <small className="text-muted d-block mb-1">Comisión</small>
            <strong className="fs-5">{comision.nombre}</strong>
          </div>
          <div className="col-md-3">
            <small className="text-muted d-block mb-1">Materia</small>
            <strong className="fs-5">{materia.nombre}</strong>
          </div>
          <div className="col-md-3">
            <small className="text-muted d-block mb-1">Materiales</small>
            <strong className="fs-5">{pagination.total}</strong>
          </div>
          <div className="col-md-3">
            <small className="text-muted d-block mb-1">Actividades</small>
            <strong className="fs-5">{actividades.length}</strong>
          </div>
        </div>
      </div>

      <div className="d-flex justify-content-between align-items-center mb-3">
        <h5 className="fw-semibold mb-0">
          <i className="bi bi-clipboard-check me-2"></i>Actividades
        </h5>
        <button
          className="btn btn-sm btn-outline-primary"
          onClick={() => navigate(`/profesor/comision/${comisionId}/materia/${materiaId}/actividades/nueva`, { state: { comisionMateriaId: getComisionMateriaId() } })}
        >
          <i className="bi bi-plus-lg me-1"></i>Crear
        </button>
      </div>

      {actividadesLoading ? (
        <div className="text-center py-4">
          <div className="spinner-border text-success"><span className="visually-hidden">Cargando...</span></div>
        </div>
      ) : actividades.length === 0 ? (
        <div className="card-edu p-4 text-center mb-4">
          <i className="bi bi-clipboard" style={{ fontSize: '3rem', color: 'var(--border-color)' }}></i>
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
                    <p className="text-muted small mb-2" style={{ overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                      {actividad.descripcion}
                    </p>
                  )}
                  <p className="small text-muted mb-1">
                    <i className="bi bi-calendar-event me-1"></i>Limite: {formatDate(actividad.fechaLimite)}
                  </p>
                  <p className="small text-muted mb-0">
                    <i className="bi bi-people me-1"></i>{actividad.totalEntregas} entregas
                  </p>
                </div>
                <div className="card-footer bg-transparent border-top">
                  <button
                    className="btn btn-sm btn-outline-primary w-100"
                    onClick={() => navigate(`/profesor/actividades/${actividad.id}`)}
                  >
                    <i className="bi bi-eye me-1"></i>Ver actividad
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card-edu p-3 mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-md-6">
            <div className="search-bar">
              <i className="bi bi-search search-icon"></i>
              <input type="text" className="form-control" placeholder="Buscar en materiales..."
                     value={filters.query} onChange={(e) => handleFilterChange('query', e.target.value)} />
            </div>
          </div>
          <div className="col-md-4">
            <select className="form-select form-control-edu" value={filters.tipo}
                    onChange={(e) => handleFilterChange('tipo', e.target.value)}>
              {TIPOS_MATERIAL.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <button className="btn btn-outline-primary w-100" onClick={() => { setFilters({ query: '', tipo: '' }); setPage(1); }}>
              Limpiar
            </button>
          </div>
        </div>
      </div>

      {materiales.length === 0 ? (
        <div className="text-center py-5">
          <i className="bi bi-folder2-open" style={{ fontSize: '4rem', color: 'var(--border-color)' }}></i>
          <h4 className="mt-3">No hay materiales</h4>
          <p className="text-muted">Subí material para esta materia y comisión.</p>
        </div>
      ) : (
        <div className="row g-3">
          {materiales.map((material) => (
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
                    <p className="text-muted small mb-2" style={{ overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                      {material.descripcion}
                    </p>
                  )}
                  <p className="small text-muted mb-1"><i className="bi bi-book me-1"></i>{material.materiaNombre}</p>
                  <p className="small text-muted mb-0"><i className="bi bi-person me-1"></i>{material.profesorNombre}</p>
                </div>
                <div className="card-footer bg-transparent border-top d-flex gap-2">
                  {material.archivo && (
                    <button type="button" onClick={() => navigate(`/materiales/${material.id}`)} className="btn btn-sm btn-primary flex-grow-1">
                      <i className="bi bi-eye me-1"></i>Ver
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProfesorMateriaDetail;
