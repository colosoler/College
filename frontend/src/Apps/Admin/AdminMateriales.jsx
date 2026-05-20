import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { comisionService, materiaService, materialService, userService } from '../../Services/api';
import { useDebouncedValue } from '../../Hooks/useDebouncedValue';
import { Alert } from '../../Components/Alert';
import { DeleteConfirm } from '../../Components/DeleteConfirm';
import '../../styles/admin-panel.css';

const readList = (response) => {
  const data = response.data?.data || response.data?.materias || response.data || [];
  return Array.isArray(data) ? data : [];
};

function SearchableFilter({ label, icon, value, options, onChange, allLabel, placeholder }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const selected = options.find((option) => String(option.value) === String(value));
  const normalizedSearch = search.trim().toLowerCase();
  const filteredOptions = normalizedSearch
    ? options.filter((option) =>
        `${option.label} ${option.meta || ''}`.toLowerCase().includes(normalizedSearch)
      )
    : options;

  const handleSelect = (nextValue) => {
    onChange(nextValue);
    setOpen(false);
    setSearch('');
  };

  return (
    <div className="admin-filter-control">
      <button
        type="button"
        className={`admin-filter-trigger ${value ? 'active' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
      >
        <i className={`bi ${icon}`} />
        <span>
          <small>{label}</small>
          <strong>{selected?.label || allLabel}</strong>
        </span>
        <i className="bi bi-chevron-down ms-auto" />
      </button>

      {open && (
        <div className="admin-filter-menu">
          <div className="admin-search-bar admin-filter-search">
            <i className="bi bi-search admin-search-icon" />
            <input
              className="form-control form-control-sm"
              type="search"
              placeholder={placeholder}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              autoFocus
            />
          </div>

          <button
            type="button"
            className={`admin-filter-option ${!value ? 'active' : ''}`}
            onClick={() => handleSelect('')}
          >
            {allLabel}
          </button>

          {filteredOptions.length === 0 ? (
            <div className="admin-filter-empty">Sin resultados</div>
          ) : (
            filteredOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`admin-filter-option ${String(value) === String(option.value) ? 'active' : ''}`}
                onClick={() => handleSelect(String(option.value))}
              >
                <span>{option.label}</span>
                {option.meta && <small>{option.meta}</small>}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export function AdminMateriales() {
  const [materiales, setMateriales] = useState([]);
  const [materias, setMaterias] = useState([]);
  const [profesores, setProfesores] = useState([]);
  const [comisiones, setComisiones] = useState([]);
  const [filters, setFilters] = useState({ materiaId: '', profesorId: '', comisionId: '' });
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteAlert, setDeleteAlert] = useState({ show: false, message: '', variant: 'success' });
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });
  const debouncedQuery = useDebouncedValue(query.trim(), 350);

  useEffect(() => {
    loadFilterOptions();
  }, []);

  useEffect(() => {
    loadMateriales();
  }, [debouncedQuery, filters, page]);

  const loadFilterOptions = async () => {
    try {
      const [materiasRes, usersRes, comisionesRes] = await Promise.all([
        materiaService.getAll(),
        userService.getAll(),
        comisionService.getAll({ limit: 1000 }),
      ]);
      setMaterias(readList(materiasRes));
      setProfesores(readList(usersRes).filter((user) => user.role === 'PROFESOR'));
      setComisiones(readList(comisionesRes));
    } catch {
      setMaterias([]);
      setProfesores([]);
      setComisiones([]);
    }
  };

  const loadMateriales = async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 12 };
      if (debouncedQuery) params.query = debouncedQuery;
      if (filters.materiaId) params.materiaId = filters.materiaId;
      if (filters.profesorId) params.profesorId = filters.profesorId;
      if (filters.comisionId) params.comisionId = filters.comisionId;

      const res = await materialService.getAll(params);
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

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const clearFilters = () => {
    setQuery('');
    setFilters({ materiaId: '', profesorId: '', comisionId: '' });
    setPage(1);
  };

  const showDeleteAlert = (message, variant = 'success') => {
    setDeleteAlert({ show: true, message, variant });
  };

  const handleDeleteMaterial = async () => {
    if (!deleteTarget) return;
    try {
      await materialService.delete(deleteTarget.id);
      setDeleteTarget(null);
      showDeleteAlert('Material eliminado correctamente');
      await loadMateriales();
    } catch (err) {
      showDeleteAlert(err.response?.data?.message || 'Error al eliminar material', 'danger');
    }
  };

  const materiaOptions = materias.map((materia) => ({
    value: materia.id,
    label: materia.nombre,
    meta: materia.anio ? `${materia.anio}° año` : '',
  }));
  const profesorOptions = profesores.map((profesor) => ({
    value: profesor.id,
    label: `${profesor.name || ''} ${profesor.surname || ''}`.trim() || profesor.username || profesor.email,
    meta: profesor.email,
  }));
  const comisionOptions = comisiones.map((comision) => ({
    value: comision.id,
    label: comision.nombre,
    meta: `${comision.anio ? `${comision.anio}° año` : ''}${comision.turno ? ` · ${comision.turno}` : ''}`.trim(),
  }));
  const hasActiveFilters = Boolean(query || filters.materiaId || filters.profesorId || filters.comisionId);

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

      {error && (
        <div className="alert alert-danger alert-dismissible fade show">
          {error}
          <button type="button" className="btn-close" onClick={() => setError('')} />
        </div>
      )}

      <div className="card border-0 shadow-sm mb-4">
        <div className="admin-card-head">
          <h5 className="mb-1">Buscar materiales</h5>
          <p className="text-muted mb-0">Filtra por texto, materia, profesor o comisión.</p>
        </div>
        <div className="admin-card-body">
          <div className="admin-material-filters">
            <div className="admin-search-bar admin-material-query">
              <i className="bi bi-search admin-search-icon" />
              <input
                className="form-control"
                type="search"
                placeholder="Buscar por título o descripción..."
                value={query}
                onChange={(event) => handleSearchChange(event.target.value)}
              />
            </div>

            <SearchableFilter
              label="Materia"
              icon="bi-book"
              value={filters.materiaId}
              options={materiaOptions}
              onChange={(value) => handleFilterChange('materiaId', value)}
              allLabel="Todas las materias"
              placeholder="Buscar materia..."
            />

            <SearchableFilter
              label="Profesor"
              icon="bi-person"
              value={filters.profesorId}
              options={profesorOptions}
              onChange={(value) => handleFilterChange('profesorId', value)}
              allLabel="Todos los profesores"
              placeholder="Buscar profesor..."
            />

            <SearchableFilter
              label="Comisión"
              icon="bi-people"
              value={filters.comisionId}
              options={comisionOptions}
              onChange={(value) => handleFilterChange('comisionId', value)}
              allLabel="Todas las comisiones"
              placeholder="Buscar comisión..."
            />

            <button
              type="button"
              className="btn btn-outline-secondary admin-filter-clear"
              onClick={clearFilters}
              disabled={!hasActiveFilters}
            >
              Limpiar
            </button>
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
                    const profesorData = material.profesor || material.user || material.usuario;
                    const profesorNombre = profesorData?.name || profesorData?.surname
                      ? `${profesorData?.name || ''} ${profesorData?.surname || ''}`.trim()
                      : profesorData?.username;
                    const autor = material.profesorNombre || profesorNombre || 'Sin profesor';

                    return (
                      <tr key={material.id}>
                        <td>{material.titulo || material.nombre || 'Sin título'}</td>
                        <td>{materiaName}</td>
                        <td>{comisionName}</td>
                        <td>{material.tipo?.replaceAll('_', ' ') || 'Sin tipo'}</td>
                        <td>{autor}</td>
                        <td>
                          <div className="d-flex gap-2 justify-content-end">
                          {material.archivo ? (
                            <Link
                              to={`/materiales/${material.id}`}
                              className="mini-btn"
                            >
                              Ver
                            </Link>
                          ) : (
                            <span className="chip chip-gray">Sin archivo</span>
                          )}
                            <button
                              type="button"
                              className="mini-btn mini-btn-danger"
                              onClick={() => setDeleteTarget(material)}
                            >
                              Eliminar
                            </button>
                          </div>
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

      <DeleteConfirm
        show={!!deleteTarget}
        onHide={() => setDeleteTarget(null)}
        onConfirm={handleDeleteMaterial}
        message="¿Estás seguro de eliminar este material?"
        materialTitle={deleteTarget?.titulo || deleteTarget?.nombre}
        confirmText="eliminación"
        buttonTitle="Eliminar"
      />
    </div>
  );
}

export default AdminMateriales;
