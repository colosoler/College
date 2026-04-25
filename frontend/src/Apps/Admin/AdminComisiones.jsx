import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { comisionService, materiaService, userService } from '../../Services/api';
import '../../styles/admin-panel.css';

export function AdminComisiones() {
  const [comisiones, setComisiones] = useState([]);
  const [materias, setMaterias] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [newComision, setNewComision] = useState({ nombre: '', anio: 1, turno: '', descripcion: '' });
  const [editingComision, setEditingComision] = useState(null);
  const [selectedComision, setSelectedComision] = useState(null);
  const [expandedYear, setExpandedYear] = useState(null);
  const [addMateriaData, setAddMateriaData] = useState({ materiaId: '', profesorId: '' });
  const [alumnoQuery, setAlumnoQuery] = useState('');
  const [alumnoResults, setAlumnoResults] = useState([]);
  const [alumnoSearching, setAlumnoSearching] = useState(false);
  const searchTimeout = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadComisiones();
    loadMaterias();
    loadUsers();
  }, []);

  const loadComisiones = async () => {
    setLoading(true);
    try {
      const res = await comisionService.getAll();
      const data = res.data?.data || res.data || [];
      setComisiones(Array.isArray(data) ? data : []);
    } catch {
      setError('Error al cargar comisiones');
    } finally {
      setLoading(false);
    }
  };

  const loadMaterias = async () => {
    try {
      const res = await materiaService.getAll();
      const data = res.data?.materias || res.data?.data || res.data || [];
      setMaterias(Array.isArray(data) ? data : []);
    } catch {
      setMaterias([]);
    }
  };

  const loadUsers = async () => {
    try {
      const res = await userService.getAll();
      const data = res.data?.data || res.data || [];
      setUsers(Array.isArray(data) ? data : []);
    } catch {
      setUsers([]);
    }
  };

  const loadComisionDetail = async (id) => {
    try {
      const res = await comisionService.getById(id);
      setSelectedComision(res.data);
    } catch {
      setError('Error al cargar comisión seleccionada');
    }
  };

  const handleCreateComision = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await comisionService.create({
        nombre: newComision.nombre,
        anio: Number(newComision.anio),
        turno: newComision.turno || undefined,
        descripcion: newComision.descripcion || undefined
      });
      setSuccess('Comisión creada correctamente');
      setNewComision({ nombre: '', anio: 1, turno: '', descripcion: '' });
      loadComisiones();
      navigate('/admin/comisiones');
    } catch (err) {
      setError(err.response?.data?.message || 'Error al crear comisión');
    }
  };

  const handleUpdateComision = async (e) => {
    e.preventDefault();
    if (!editingComision) return;
    setError('');
    setSuccess('');
    try {
      await comisionService.update(editingComision.id, {
        nombre: editingComision.nombre,
        anio: Number(editingComision.anio),
        turno: editingComision.turno || undefined,
        descripcion: editingComision.descripcion || undefined
      });
      setSuccess('Comisión actualizada correctamente');
      setEditingComision(null);
      loadComisiones();
      if (selectedComision?.id === editingComision.id) {
        loadComisionDetail(editingComision.id);
      }
      navigate('/admin/comisiones');
    } catch (err) {
      setError(err.response?.data?.message || 'Error al actualizar comisión');
    }
  };

  const handleDeleteComision = async (id) => {
    if (!confirm('¿Eliminar esta comisión y todo su contenido?')) return;
    setError('');
    setSuccess('');
    try {
      await comisionService.delete(id);
      setSuccess('Comisión eliminada correctamente');
      if (selectedComision?.id === id) {
        setSelectedComision(null);
      }
      loadComisiones();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al eliminar comisión');
    }
  };

  const handleAddMateria = async (e) => {
    e.preventDefault();
    if (!selectedComision) return;
    setError('');
    setSuccess('');
    try {
      await comisionService.addMateria(
        selectedComision.id,
        Number(addMateriaData.materiaId),
        Number(addMateriaData.profesorId)
      );
      setSuccess('Materia asignada correctamente');
      setAddMateriaData({ materiaId: '', profesorId: '' });
      loadComisionDetail(selectedComision.id);
      loadComisiones();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al asignar materia');
    }
  };

  const handleRemoveMateria = async (comisionMateriaId) => {
    if (!confirm('¿Quitar esta materia de la comisión?')) return;
    setError('');
    setSuccess('');
    try {
      await comisionService.removeMateria(comisionMateriaId);
      setSuccess('Materia removida correctamente');
      if (selectedComision) {
        loadComisionDetail(selectedComision.id);
      }
      loadComisiones();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al quitar materia');
    }
  };

  const handleSearchAlumno = (query) => {
    setAlumnoQuery(query);
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    if (query.length < 2) {
      setAlumnoResults([]);
      return;
    }

    setAlumnoSearching(true);
    searchTimeout.current = setTimeout(async () => {
      try {
        const res = await userService.search(query, 'ALUMNO');
        setAlumnoResults(res.data?.data || res.data || []);
      } catch {
        setAlumnoResults([]);
      } finally {
        setAlumnoSearching(false);
      }
    }, 300);
  };

  const handleAddAlumno = async (alumnoId) => {
    if (!selectedComision) return;
    setError('');
    setSuccess('');
    try {
      await comisionService.addAlumno(selectedComision.id, alumnoId);
      setSuccess('Alumno asignado correctamente');
      setAlumnoQuery('');
      setAlumnoResults([]);
      loadComisionDetail(selectedComision.id);
    } catch (err) {
      setError(err.response?.data?.message || 'Error al asignar alumno');
    }
  };

  const handleRemoveAlumno = async (alumnoId) => {
    if (!selectedComision) return;
    if (!confirm('¿Quitar este alumno de la comisión?')) return;
    setError('');
    setSuccess('');
    try {
      await comisionService.removeAlumno(selectedComision.id, alumnoId);
      setSuccess('Alumno removido correctamente');
      loadComisionDetail(selectedComision.id);
    } catch (err) {
      setError(err.response?.data?.message || 'Error al quitar alumno');
    }
  };

  const profesores = users.filter((u) => u.role === 'PROFESOR');
  const materiasForComision = selectedComision
    ? materias.filter((m) => m.anio === selectedComision.anio)
    : [];

  const comisionesByYear = comisiones.reduce((acc, comision) => {
    const year = comision.anio || 1;
    if (!acc[year]) acc[year] = [];
    acc[year].push(comision);
    return acc;
  }, {});

  return (
    <div className="container py-4">
      <div className="option-wrapper mb-4">
        <div className="option-header">
          <div>
            <span className="option-badge badge-teal">Administración</span>
            <div className="option-title">Comisiones</div>
          </div>
          <div className="option-desc">Administra comisiones, asigna materias y gestiona alumnos desde un panel claro.</div>
        </div>
      </div>

      <div className="d-flex align-items-center justify-content-between mb-4">
        <div>
          <small className="text-muted">Selecciona una comisión para ver su detalle y trabajar sobre sus materias o alumnos.</small>
        </div>
        <div className="d-flex gap-2">
          <Link to="/admin/dashboard" className="btn btn-outline-secondary">Panel</Link>
          <Link to="/admin/materias" className="btn btn-outline-secondary">Materias</Link>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger alert-dismissible fade show">
          {error}
          <button type="button" className="btn-close" onClick={() => setError('')} />
        </div>
      )}
      {success && (
        <div className="alert alert-success alert-dismissible fade show">
          {success}
          <button type="button" className="btn-close" onClick={() => setSuccess('')} />
        </div>
      )}

      <div className="admin-panel-grid">
        <div className="admin-sidebar">
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-header bg-white">
              <h5 className="mb-0">{editingComision ? 'Editar Comisión' : 'Nueva Comisión'}</h5>
            </div>
            <div className="card-body">
              <form onSubmit={editingComision ? handleUpdateComision : handleCreateComision}>
                <div className="mb-3">
                  <label className="form-label">Nombre</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Ej: 1°A, 3°B"
                    value={editingComision ? editingComision.nombre : newComision.nombre}
                    onChange={(e) => editingComision
                      ? setEditingComision({ ...editingComision, nombre: e.target.value })
                      : setNewComision({ ...newComision, nombre: e.target.value })}
                    required
                  />
                </div>
                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label className="form-label">Año</label>
                    <input
                      type="number"
                      className="form-control"
                      min={1}
                      max={7}
                      value={editingComision ? editingComision.anio : newComision.anio}
                      onChange={(e) => editingComision
                        ? setEditingComision({ ...editingComision, anio: e.target.value })
                        : setNewComision({ ...newComision, anio: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Turno</label>
                    <select
                      className="form-select"
                      value={editingComision ? (editingComision.turno || '') : newComision.turno}
                      onChange={(e) => editingComision
                        ? setEditingComision({ ...editingComision, turno: e.target.value })
                        : setNewComision({ ...newComision, turno: e.target.value })}
                    >
                      <option value="">Sin especificar</option>
                      <option value="Mañana">Mañana</option>
                      <option value="Tarde">Tarde</option>
                      <option value="Noche">Noche</option>
                    </select>
                  </div>
                </div>
                <div className="mb-3">
                  <label className="form-label">Descripción <small className="text-muted">(opcional)</small></label>
                  <input
                    type="text"
                    className="form-control"
                    value={editingComision ? (editingComision.descripcion || '') : newComision.descripcion}
                    onChange={(e) => editingComision
                      ? setEditingComision({ ...editingComision, descripcion: e.target.value })
                      : setNewComision({ ...newComision, descripcion: e.target.value })}
                  />
                </div>
                <div className="d-flex gap-2">
                  <button type="submit" className="btn btn-primary flex-grow-1">
                    <i className={`bi ${editingComision ? 'bi-check-lg' : 'bi-plus-circle'} me-2`} />
                    {editingComision ? 'Guardar' : 'Crear Comisión'}
                  </button>
                  {editingComision && (
                    <button type="button" className="btn btn-outline-secondary" onClick={() => setEditingComision(null)}>
                      Cancelar
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>

          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white d-flex justify-content-between align-items-center">
              <h5 className="mb-0">Comisiones por Año</h5>
              <button className="btn btn-outline-secondary btn-sm" onClick={loadComisiones}>
                <i className="bi bi-arrow-clockwise" />
              </button>
            </div>
            <div className="card-body p-0">
              {loading ? (
                <div className="text-center py-4"><div className="spinner-border text-primary" /></div>
              ) : comisiones.length === 0 ? (
                <div className="text-center text-muted py-4">No hay comisiones creadas aún.</div>
              ) : (
                <div className="accordion accordion-flush" id="comisionesAccordion">
                  {Object.keys(comisionesByYear).sort((a, b) => a - b).map((year) => (
                    <div key={year} className="accordion-item">
                      <h2 className="accordion-header">
                        <button
                          className={`accordion-button ${expandedYear === year ? '' : 'collapsed'}`}
                          type="button"
                          onClick={() => setExpandedYear(expandedYear === year ? null : year)}
                        >
                          <i className="bi bi-folder me-2" />
                          {year}° Año
                          <span className="badge bg-secondary ms-2">{comisionesByYear[year].length}</span>
                        </button>
                      </h2>
                      <div className={`accordion-collapse collapse ${expandedYear === year ? 'show' : ''}`}>
                        <div className="list-group list-group-flush">
                          {comisionesByYear[year].map((comision) => (
                            <button
                              key={comision.id}
                              type="button"
                              className={`list-group-item list-group-item-action ${selectedComision?.id === comision.id ? 'active' : ''}`}
                              onClick={() => loadComisionDetail(comision.id)}
                            >
                              <div className="d-flex justify-content-between align-items-center">
                                <div>
                                  <strong>{comision.nombre}</strong>
                                  <small className="d-block text-muted">
                                    {comision.turno ? `Turno ${comision.turno}` : 'Sin turno'}
                                  </small>
                                </div>
                                <div className="d-flex align-items-center gap-1">
                                  <span className="badge bg-secondary">{comision.materias?.length || 0} mat.</span>
                                  <span className="badge bg-info text-dark">{comision._count?.alumnos || 0} al.</span>
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="admin-main">
          {!selectedComision ? (
            <div className="card border-0 shadow-sm">
              <div className="admin-card-body text-center text-muted py-5">
                <i className="bi bi-arrow-left-circle fs-1 d-block mb-3" />
                Seleccioná una comisión para ver su detalle y sus materias/alumnos.
              </div>
            </div>
          ) : (
            <>
              <div className="card border-0 shadow-sm mb-3">
                <div className="admin-card-head">
                  <div className="admin-topbar">
                    <div>
                      <div className="admin-name">{selectedComision.nombre}</div>
                      <div className="admin-meta">
                        {selectedComision.anio}° Año · {selectedComision.turno || 'Turno no definido'}
                      </div>
                    </div>
                    <div className="d-flex gap-2">
                      <button className="mini-btn" type="button" onClick={() => setEditingComision({ ...selectedComision })}>
                        Editar
                      </button>
                      <button className="btn btn-outline-danger btn-sm" type="button" onClick={() => handleDeleteComision(selectedComision.id)}>
                        <i className="bi bi-trash me-1" />Eliminar
                      </button>
                    </div>
                  </div>
                </div>
                <div className="admin-card-body">
                  <p className="text-muted mb-0">{selectedComision.descripcion || 'Sin descripción agregada.'}</p>
                </div>
              </div>

              <div className="card border-0 shadow-sm mb-3">
                <div className="admin-card-head">
                  <div className="admin-name">Materias asignadas</div>
                </div>
                <div className="admin-card-body">
                  {selectedComision.materias?.length > 0 ? (
                    <div className="list-group list-group-flush mb-3">
                      {selectedComision.materias.map((cm) => (
                        <div key={cm.id} className="list-group-item d-flex justify-content-between align-items-center px-0 py-2">
                          <div>
                            <strong>{cm.materia.nombre}</strong>
                            <small className="d-block text-muted">Prof: {cm.profesor.name} {cm.profesor.surname}</small>
                          </div>
                          <button className="btn btn-outline-danger btn-sm" type="button" onClick={() => handleRemoveMateria(cm.id)}>
                            <i className="bi bi-x-lg" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted mb-0">No hay materias asignadas a esta comisión.</p>
                  )}
                </div>
              </div>

              <div className="card border-0 shadow-sm mb-3">
                <div className="admin-card-head">
                  <div className="admin-name">Asignar materia</div>
                </div>
                <div className="admin-card-body">
                  <form onSubmit={handleAddMateria} className="row g-3 align-items-end">
                    <div className="col-md-5">
                      <label className="form-label small">Materia ({selectedComision.anio}° año)</label>
                      <select
                        className="form-select form-select-sm"
                        value={addMateriaData.materiaId}
                        onChange={(e) => setAddMateriaData({ ...addMateriaData, materiaId: e.target.value })}
                        required
                      >
                        <option value="">Seleccionar...</option>
                        {materiasForComision.map((materia) => (
                          <option key={materia.id} value={materia.id}>{materia.nombre}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-5">
                      <label className="form-label small">Profesor</label>
                      <select
                        className="form-select form-select-sm"
                        value={addMateriaData.profesorId}
                        onChange={(e) => setAddMateriaData({ ...addMateriaData, profesorId: e.target.value })}
                        required
                      >
                        <option value="">Seleccionar...</option>
                        {profesores.map((profesor) => (
                          <option key={profesor.id} value={profesor.id}>{profesor.name} {profesor.surname}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-2">
                      <button type="submit" className="btn btn-primary btn-sm w-100">
                        <i className="bi bi-plus" />
                      </button>
                    </div>
                  </form>
                </div>
              </div>

              <div className="card border-0 shadow-sm">
                <div className="admin-card-head">
                  <div className="admin-name">Alumnos</div>
                </div>
                <div className="admin-card-body">
                  {selectedComision.alumnos?.length > 0 ? (
                    <div className="list-group list-group-flush mb-3">
                      {selectedComision.alumnos.map((ac) => (
                        <div key={ac.id} className="list-group-item d-flex justify-content-between align-items-center px-0 py-2">
                          <div>
                            <strong>{ac.alumno.name} {ac.alumno.surname}</strong>
                            <small className="d-block text-muted">{ac.alumno.email}</small>
                          </div>
                          <button className="btn btn-outline-danger btn-sm" type="button" onClick={() => handleRemoveAlumno(ac.alumno.id)}>
                            <i className="bi bi-x-lg" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted mb-3">No hay alumnos en esta comisión.</p>
                  )}

                  <label className="form-label small">Buscar alumno por nombre o apellido</label>
                  <div className="position-relative">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Escribí al menos 2 caracteres..."
                      value={alumnoQuery}
                      onChange={(e) => handleSearchAlumno(e.target.value)}
                    />
                    {alumnoSearching && (
                      <div className="position-absolute end-0 top-50 translate-middle-y me-2">
                        <div className="spinner-border spinner-border-sm text-primary" />
                      </div>
                    )}
                    {alumnoResults.length > 0 && (
                      <div className="list-group position-absolute w-100 shadow-sm" style={{ zIndex: 10, maxHeight: '240px', overflowY: 'auto' }}>
                        {alumnoResults.map((alumno) => (
                          <button
                            key={alumno.id}
                            type="button"
                            className="list-group-item list-group-item-action py-2"
                            onClick={() => handleAddAlumno(alumno.id)}
                          >
                            <strong>{alumno.name} {alumno.surname}</strong>
                            <small className="d-block text-muted">{alumno.email}</small>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminComisiones;
