import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { materialService, comisionService } from '../../Services/api';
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

export const ProfesorMateriales = () => {
  const navigate = useNavigate();
  const [materiales, setMateriales] = useState([]);
  const [comisiones, setComisiones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ comisionId: '', materiaId: '', tipo: '', query: '' });
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });
  const [alert, setAlert] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ show: false, materialId: null });
  const debouncedQuery = useDebouncedValue(filters.query.trim(), 350);

  useEffect(() => {
    loadComisiones();
  }, []);

  useEffect(() => {
    loadMateriales();
  }, [filters.comisionId, filters.materiaId, filters.tipo, debouncedQuery, page]);

  const loadComisiones = async () => {
    try {
      const res = await comisionService.getMyComisiones();
      setComisiones(res.data?.data || res.data || []);
    } catch (e) { console.error(e); }
  };

  const loadMateriales = async () => {
    try {
      setLoading(true);
      const params = { page, limit: 12 };
      if (debouncedQuery) params.query = debouncedQuery;
      if (filters.tipo) params.tipo = filters.tipo;
      if (filters.comisionId) params.comisionId = filters.comisionId;
      if (filters.materiaId) params.materiaId = filters.materiaId;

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
    setFilters(prev => {
      const next = { ...prev, [key]: value };
      if (key === 'comisionId') next.materiaId = '';
      return next;
    });
    setPage(1);
  };

  const showAlert = (text, type = 'success') => {
    setAlert({ text, type });
    setTimeout(() => setAlert(null), 3000);
  };

  const handleDeleteMaterial = async () => {
    try {
      await materialService.delete(deleteModal.materialId);
      setDeleteModal({ show: false, materialId: null });
      showAlert('Material eliminado');
      loadMateriales();
    } catch {
      showAlert('Error al eliminar', 'danger');
    }
  };

  const materias = useMemo(() => {
    const filtered = filters.comisionId
      ? comisiones.filter((cm) => String(cm.comision?.id) === String(filters.comisionId))
      : comisiones;
    return Array.from(new Map(filtered.map((c) => [c.materia?.id, c.materia])).values()).filter(Boolean);
  }, [comisiones, filters.comisionId]);

  const comisionesOptions = useMemo(
    () => Array.from(new Map(comisiones.map((c) => [c.comision?.id, c.comision])).values()).filter(Boolean),
    [comisiones]
  );

  return (
    <div className="container py-4">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h3 fw-bold text-primary-edu">
            <i className="bi bi-folder me-2"></i>Mis Materiales
          </h1>
          <p className="text-muted">Gestioná los materiales que subiste</p>
        </div>
        <Link to="/profesor/subir" className="btn btn-primary">
          <i className="bi bi-cloud-upload me-2"></i>Subir Material
        </Link>
      </div>

      {alert && (
        <div className={`alert alert-${alert.type} alert-dismissible fade show`}>{alert.text}</div>
      )}

      {/* Filters */}
      <div className="card-edu p-3 mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-md-4">
            <div className="search-bar">
              <i className="bi bi-search search-icon"></i>
              <input type="text" className="form-control" placeholder="Buscar materiales..."
                     value={filters.query} onChange={(e) => handleFilterChange('query', e.target.value)} />
            </div>
          </div>
          <div className="col-12 col-md-2">
            <select className="form-select form-control-edu" value={filters.materiaId}
                    onChange={(e) => handleFilterChange('materiaId', e.target.value)}>
              <option value="">Todas las materias</option>
              {materias.map((m) => (
                <option key={m.id} value={m.id}>{m.nombre}</option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-2">
            <select className="form-select form-control-edu" value={filters.comisionId}
                    onChange={(e) => handleFilterChange('comisionId', e.target.value)}>
              <option value="">Todas las comisiones</option>
              {comisionesOptions.map((c) => (
                <option key={c.id} value={c.id}>{c.nombre}</option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-2">
            <select className="form-select form-control-edu" value={filters.tipo}
                    onChange={(e) => handleFilterChange('tipo', e.target.value)}>
              {TIPOS_MATERIAL.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-2">
            <button className="btn btn-outline-primary w-100"
                    onClick={() => { setFilters({ comisionId: '', materiaId: '', tipo: '', query: '' }); setPage(1); }}>
              Limpiar
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h5 className="mb-0 fw-semibold">Materiales</h5>
        <span className="text-muted small">{pagination.total} materiales</span>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-success"><span className="visually-hidden">Cargando...</span></div>
        </div>
      ) : materiales.length === 0 ? (
        <div className="empty-state">
          <i className="bi bi-file-earmark-text" style={{ fontSize: '4rem', color: 'var(--border-color)' }}></i>
          <h4 className="mt-3">No hay materiales</h4>
          <p className="text-muted">Empezá subiendo tu primer material</p>
          <Link to="/profesor/subir" className="btn btn-primary">
            <i className="bi bi-cloud-upload me-2"></i>Subir Material
          </Link>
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
                      <i className="bi bi-people me-1"></i>{material.comisionNombre}
                    </p>
                  </div>
                  <div className="card-footer bg-transparent border-top d-flex gap-2">
                    {material.archivo && (
                      <a href={material.archivo} target="_blank" rel="noopener noreferrer"
                         className="btn btn-sm btn-outline-primary">
                        <i className="bi bi-eye me-1"></i>Ver
                      </a>
                    )}
                    <button className="btn btn-sm btn-outline-secondary"
                            onClick={() => navigate(`/profesor/editar/${material.id}`)}>
                      <i className="bi bi-pencil me-1"></i>Editar
                    </button>
                    <button className="btn btn-sm btn-outline-danger"
                            onClick={() => setDeleteModal({ show: true, materialId: material.id })}>
                      <i className="bi bi-trash"></i>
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

      {/* Delete Modal */}
      {deleteModal.show && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Eliminar Material</h5>
                <button type="button" className="btn-close" onClick={() => setDeleteModal({ show: false, materialId: null })}></button>
              </div>
              <div className="modal-body">
                <p>¿Estás seguro de que querés eliminar este material? Esta acción no se puede deshacer.</p>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setDeleteModal({ show: false, materialId: null })}>Cancelar</button>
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
