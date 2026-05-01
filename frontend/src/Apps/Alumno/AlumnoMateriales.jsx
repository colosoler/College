import React, { useState, useEffect } from 'react';
import { comisionService, materialService } from '../../Services/api';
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

export const AlumnoMateriales = () => {
  const [materiales, setMateriales] = useState([]);
  const [comisiones, setComisiones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ comisionId: '', tipo: '', query: '' });
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    loadComisiones();
  }, []);

  useEffect(() => {
    loadMateriales();
  }, [filters, page]);

  const loadComisiones = async () => {
    try {
      const res = await comisionService.getComisionesAlumno();
      setComisiones(res.data?.data || res.data || []);
    } catch (error) {
      console.error('Error cargando comisiones:', error);
    }
  };

  const loadMateriales = async () => {
    try {
      setLoading(true);
      const params = { page, limit: 12 };
      if (filters.query) params.query = filters.query;
      if (filters.tipo) params.tipo = filters.tipo;
      if (filters.comisionId) params.comisionId = filters.comisionId;

      const res = await materialService.getForAlumno(params);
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
    setFilters(prev => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const showAlert = (text, type = 'success') => {
    setAlert({ text, type });
    setTimeout(() => setAlert(null), 3000);
  };

  const handleShare = async (material) => {
    const url = material.archivo || `${window.location.origin}/alumno/materiales`;
    try {
      if (navigator.share) {
        await navigator.share({ title: material.titulo, url });
      } else {
        await navigator.clipboard.writeText(url);
        showAlert('Enlace copiado al portapapeles');
      }
    } catch { /* user cancelled */ }
  };

  return (
    <div className="container py-4">
      {/* Header */}
      <div className="mb-4">
        <h1 className="h3 fw-bold text-primary-edu">
          <i className="bi bi-folder me-2"></i>Materiales
        </h1>
        <p className="text-muted">Explorá los materiales de tus comisiones</p>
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
              <input type="text" className="form-control" placeholder="Buscar materiales..."
                     value={filters.query} onChange={(e) => handleFilterChange('query', e.target.value)} />
            </div>
          </div>
          <div className="col-md-3">
            <select className="form-select form-control-edu" value={filters.comisionId}
                    onChange={(e) => handleFilterChange('comisionId', e.target.value)}>
              <option value="">Todas las comisiones</option>
              {comisiones.map((comision) => (
                <option key={comision.id} value={comision.id}>{comision.nombre}</option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <select className="form-select form-control-edu" value={filters.tipo}
                    onChange={(e) => handleFilterChange('tipo', e.target.value)}>
              {TIPOS_MATERIAL.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <button className="btn btn-outline-primary w-100"
                    onClick={() => { setFilters({ comisionId: '', tipo: '', query: '' }); setPage(1); }}>
              Limpiar
            </button>
          </div>
        </div>
      </div>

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
          <p className="text-muted">El administrador te asignará a comisiones para ver los materiales de tus profesores</p>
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
                    <p className="small text-muted mb-1">
                      <i className="bi bi-book me-1"></i>{material.materiaNombre}
                    </p>
                    <p className="small text-muted mb-0">
                      <i className="bi bi-person me-1"></i>{material.profesorNombre}
                    </p>
                  </div>
                  <div className="card-footer bg-transparent border-top d-flex gap-2">
                    {material.archivo && (
                      <a href={material.archivo} target="_blank" rel="noopener noreferrer"
                         className="btn btn-sm btn-primary flex-grow-1">
                        <i className="bi bi-eye me-1"></i>Ver
                      </a>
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

export default AlumnoMateriales;
