import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { materialService } from '../../Services/api';
import { useDebouncedValue } from '../../Hooks/useDebouncedValue';
import '../../styles/admin-panel.css';

export function AdminMateriales() {
  const [materiales, setMateriales] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });
  const debouncedQuery = useDebouncedValue(query.trim(), 350);

  useEffect(() => {
    loadMateriales();
  }, [debouncedQuery, page]);

  const loadMateriales = async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 12 };
      const res = debouncedQuery
        ? await materialService.search(debouncedQuery, params)
        : await materialService.getAll(params);
      const data = res.data || {};
      setMateriales(data?.data || data?.materials || []);
      setPagination({ totalPages: data?.totalPages || 1, total: data?.total || data?.materials?.length || 0 });
    } catch (err) {
      setError(err.response?.data?.message || 'Error al cargar materiales');
      setMateriales([]);
      setPagination({ totalPages: 1, total: 0 });
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (value) => {
    setQuery(value);
    setPage(1);
  };

  return (
    <div className="container py-4">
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

      {error && (
        <div className="alert alert-danger alert-dismissible fade show">
          {error}
          <button type="button" className="btn-close" onClick={() => setError('')} />
        </div>
      )}

      <div className="card border-0 shadow-sm mb-4">
        <div className="admin-card-head d-flex align-items-center justify-content-between gap-3">
          <div>
            <h5 className="mb-1">Buscar materiales</h5>
            <p className="text-muted mb-0">Ingresa texto para filtrar por título, descripción, materia o comisión.</p>
          </div>
          <div className="w-100 w-md-50">
            <div className="admin-search-bar">
              <i className="bi bi-search admin-search-icon" />
              <input
                className="form-control"
                type="search"
                placeholder="Buscar materiales..."
                value={query}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="admin-card-head d-flex align-items-center justify-content-between gap-3">
          <div>
            <h5 className="mb-0">Resultados</h5>
            <small className="text-muted">{pagination.total} material(es) encontrados</small>
          </div>
        </div>
        <div className="admin-card-body">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Cargando...</span>
              </div>
            </div>
          ) : materiales.length === 0 ? (
            <div className="admin-empty-state">
              <i className="bi bi-file-earmark-text" />
              <h4 className="mt-3">No se encontró ningún material</h4>
              <p className="text-muted">Ajusta tu búsqueda o prueba con otro término.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="admin-table w-100">
                <thead>
                  <tr>
                    <th>Título</th>
                    <th>Materia</th>
                    <th>Comisión</th>
                    <th>Tipo</th>
                    <th>Subido por</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {materiales.map((material) => {
                    const materiaName = material.materia?.nombre || material.materiaNombre || 'Sin materia';
                    const comisionName = material.comision?.nombre || material.comisionNombre || 'Sin comisión';
                    const autor = material.user?.username || material.usuario?.username || material.profesor?.username || material.userId || 'Desconocido';
                    return (
                      <tr key={material.id}>
                        <td>{material.titulo || material.nombre || 'Sin título'}</td>
                        <td>{materiaName}</td>
                        <td>{comisionName}</td>
                        <td>{material.tipo?.replaceAll('_', ' ') || 'Sin tipo'}</td>
                        <td>{autor}</td>
                        <td>
                          {material.archivo ? (
                            <a
                              href={material.archivo}
                              target="_blank"
                              rel="noreferrer"
                              className="mini-btn"
                            >
                              Ver
                            </a>
                          ) : (
                            <span className="chip chip-gray">Sin archivo</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {pagination.totalPages > 1 && (
            <nav className="mt-4">
              <ul className="pagination justify-content-center">
                <li className={`page-item ${page === 1 ? 'disabled' : ''}`}>
                  <button className="page-link" onClick={() => setPage((p) => Math.max(1, p - 1))}>Anterior</button>
                </li>
                {Array.from({ length: pagination.totalPages }, (_, index) => (
                  <li key={index} className={`page-item ${page === index + 1 ? 'active' : ''}`}>
                    <button className="page-link" onClick={() => setPage(index + 1)}>{index + 1}</button>
                  </li>
                ))}
                <li className={`page-item ${page === pagination.totalPages ? 'disabled' : ''}`}>
                  <button className="page-link" onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}>Siguiente</button>
                </li>
              </ul>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminMateriales;
