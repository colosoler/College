import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { comisionService, materiaService, userService } from '../../Services/api';
import { DeleteConfirm } from '../../Components/DeleteConfirm';
import { Alert } from '../../Components/Alert';
import '../../styles/admin-panel.css';

const initialComision = { nombre: '', anio: 1, turno: '', descripcion: '' };

const readList = (response) => {
  const data = response.data?.data || response.data || [];
  return Array.isArray(data) ? data : [];
};

export function AdminComisiones() {
  const location = useLocation();
  const navigate = useNavigate();
  const isListView = location.pathname.endsWith('/listado');
  const [comisiones, setComisiones] = useState([]);
  const [materias, setMaterias] = useState([]);
  const [users, setUsers] = useState([]);
  const [newComision, setNewComision] = useState(initialComision);
  const [editingComision, setEditingComision] = useState(null);
  const [selectedComision, setSelectedComision] = useState(null);
  const [expandedYear, setExpandedYear] = useState(null);
  const [addMateriaData, setAddMateriaData] = useState({ materiaId: '', profesorId: '' });
  const [alumnoQuery, setAlumnoQuery] = useState('');
  const [alumnoResults, setAlumnoResults] = useState([]);
  const [alumnoSearching, setAlumnoSearching] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [removeMateriaTarget, setRemoveMateriaTarget] = useState(null);
  const [removeAlumnoTarget, setRemoveAlumnoTarget] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteAlert, setDeleteAlert] = useState({ show: false, message: '', variant: 'success' });
  const searchTimeout = useRef(null);

  useEffect(() => {
    loadComisiones();
    loadMaterias();
    loadUsers();
  }, []);

  const loadComisiones = async () => {
    setLoading(true);
    try {
      const res = await comisionService.getAll();
      setComisiones(readList(res));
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
      setUsers(readList(res));
    } catch {
      setUsers([]);
    }
  };

  const loadComisionDetail = async (id) => {
    try {
      const res = await comisionService.getById(id);
      setSelectedComision(res.data?.data || res.data);
    } catch {
      setError('Error al cargar comisión seleccionada');
    }
  };

  const comisionesByYear = useMemo(() => {
    return comisiones.reduce((acc, comision) => {
      const year = comision.anio || 1;
      if (!acc[year]) acc[year] = [];
      acc[year].push(comision);
      return acc;
    }, {});
  }, [comisiones]);

  const years = Object.keys(comisionesByYear).sort((a, b) => Number(a) - Number(b));
  const profesores = users.filter((user) => user.role === 'PROFESOR');
  const assignedMateriaIds = new Set((selectedComision?.materias || []).map((cm) => cm.materia?.id));
  const materiasForComision = selectedComision
    ? materias.filter((materia) => materia.anio === selectedComision.anio && !assignedMateriaIds.has(materia.id))
    : [];
  const getAlumnoComision = (alumno) => alumno.inscripciones?.[0]?.comision || null;
  const isAlumnoAssignedToOtherComision = (alumno) => {
    const comision = getAlumnoComision(alumno);
    return Boolean(comision && comision.id !== selectedComision?.id);
  };

  const clearMessages = () => {
    setError('');
    setSuccess('');
  };

  const handleCreateComision = async (event) => {
    event.preventDefault();
    clearMessages();
    setSaving(true);
    try {
      await comisionService.create({
        nombre: newComision.nombre.trim(),
        anio: Number(newComision.anio),
        turno: newComision.turno || undefined,
        descripcion: newComision.descripcion.trim() || undefined,
      });
      setNewComision(initialComision);
      await loadComisiones();
      setSuccess('Comisión creada correctamente');
      navigate('/admin/comisiones/listado');
    } catch (err) {
      setError(err.response?.data?.message || 'Error al crear comisión');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateComision = async (event) => {
    event.preventDefault();
    if (!editingComision) return;
    clearMessages();
    setSaving(true);
    try {
      await comisionService.update(editingComision.id, {
        nombre: editingComision.nombre.trim(),
        anio: Number(editingComision.anio),
        turno: editingComision.turno || undefined,
        descripcion: editingComision.descripcion?.trim() || undefined,
      });
      setEditingComision(null);
      await loadComisiones();
      await loadComisionDetail(editingComision.id);
      setSuccess('Comisión actualizada correctamente');
    } catch (err) {
      setError(err.response?.data?.message || 'Error al actualizar comisión');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteComision = async () => {
    if (!deleteTarget) return;
    clearMessages();
    try {
      await comisionService.delete(deleteTarget.id);
      if (selectedComision?.id === deleteTarget.id) setSelectedComision(null);
      setDeleteTarget(null);
      await loadComisiones();
      setDeleteAlert({ show: true, message: 'Comisión eliminada correctamente', variant: 'success' });
    } catch (err) {
      setDeleteAlert({ show: true, message: err.response?.data?.message || 'Error al eliminar comisión', variant: 'danger' });
    }
  };

  const renderDeleteAlert = () => (
    <Alert
      show={deleteAlert.show}
      message={deleteAlert.message}
      variant={deleteAlert.variant}
      onClose={() => setDeleteAlert((prev) => ({ ...prev, show: false }))}
    />
  );

  const handleAddMateria = async (event) => {
    event.preventDefault();
    if (!selectedComision) return;
    clearMessages();
    try {
      await comisionService.addMateria(
        selectedComision.id,
        Number(addMateriaData.materiaId),
        Number(addMateriaData.profesorId)
      );
      setAddMateriaData({ materiaId: '', profesorId: '' });
      await loadComisionDetail(selectedComision.id);
      await loadComisiones();
      setSuccess('Materia asignada correctamente');
    } catch (err) {
      setError(err.response?.data?.message || 'Error al asignar materia');
    }
  };

  const handleRemoveMateria = async () => {
    if (!removeMateriaTarget || !selectedComision) return;
    clearMessages();
    try {
      await comisionService.removeMateria(removeMateriaTarget.id);
      setRemoveMateriaTarget(null);
      await loadComisionDetail(selectedComision.id);
      await loadComisiones();
      setSuccess('Materia removida correctamente');
    } catch (err) {
      setError(err.response?.data?.message || 'Error al quitar materia');
    }
  };

  const handleSearchAlumno = (query) => {
    setAlumnoQuery(query);
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    if (query.trim().length < 2) {
      setAlumnoResults([]);
      setAlumnoSearching(false);
      return;
    }

    setAlumnoSearching(true);
    searchTimeout.current = setTimeout(async () => {
      try {
        const res = await userService.search(query.trim(), 'ALUMNO');
        const currentIds = new Set((selectedComision?.alumnos || []).map((ac) => ac.alumno?.id));
        const results = readList(res).filter((alumno) => !currentIds.has(alumno.id));
        setAlumnoResults(results);
      } catch {
        setAlumnoResults([]);
      } finally {
        setAlumnoSearching(false);
      }
    }, 300);
  };

  const handleAddAlumno = async (alumnoId) => {
    if (!selectedComision) return;
    clearMessages();
    try {
      await comisionService.addAlumno(selectedComision.id, alumnoId);
      setAlumnoQuery('');
      setAlumnoResults([]);
      await loadComisionDetail(selectedComision.id);
      setSuccess('Alumno asignado correctamente');
    } catch (err) {
      setError(err.response?.data?.message || 'Error al asignar alumno');
    }
  };

  const handleRemoveAlumno = async () => {
    if (!removeAlumnoTarget || !selectedComision) return;
    clearMessages();
    try {
      await comisionService.removeAlumno(selectedComision.id, removeAlumnoTarget.alumno.id);
      setRemoveAlumnoTarget(null);
      await loadComisionDetail(selectedComision.id);
      setSuccess('Alumno removido correctamente');
    } catch (err) {
      setError(err.response?.data?.message || 'Error al quitar alumno');
    }
  };

  const renderMessages = () => (
    <>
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
    </>
  );

  if (!isListView) {
    return (
      <div className="container py-4">
        {renderDeleteAlert()}
        <div className="admin-page-head mb-4">
          <div>
            <span className="option-badge badge-teal">Administración académica</span>
            <h1 className="admin-page-title">Nueva comisión</h1>
            <p className="admin-page-subtitle">Alta de grupos por año, división y turno.</p>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <Link to="/admin/dashboard" className="btn btn-outline-secondary">Panel</Link>
            <Link to="/admin/comisiones/listado" className="btn btn-primary">Ver comisiones</Link>
          </div>
        </div>

        {renderMessages()}

        <div className="admin-form-layout">
          <div className="card border-0 shadow-sm">
            <div className="admin-card-head">
              <div className="admin-name">Datos de la comisión</div>
              <div className="admin-meta">Después podrás asignarle materias, profesores y alumnos.</div>
            </div>
            <div className="admin-card-body">
              <form onSubmit={handleCreateComision}>
                <div className="mb-3">
                  <label className="form-label">Nombre</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Ej: 1A, 3B"
                    value={newComision.nombre}
                    onChange={(event) => setNewComision({ ...newComision, nombre: event.target.value })}
                    required
                  />
                </div>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label">Año</label>
                    <input
                      type="number"
                      className="form-control"
                      min={1}
                      max={7}
                      value={newComision.anio}
                      onChange={(event) => setNewComision({ ...newComision, anio: event.target.value })}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Turno</label>
                    <select
                      className="form-select"
                      value={newComision.turno}
                      onChange={(event) => setNewComision({ ...newComision, turno: event.target.value })}
                    >
                      <option value="">Sin especificar</option>
                      <option value="Mañana">Mañana</option>
                      <option value="Tarde">Tarde</option>
                      <option value="Noche">Noche</option>
                    </select>
                  </div>
                </div>
                <div className="my-4">
                  <label className="form-label">Descripción <small className="text-muted">(opcional)</small></label>
                  <input
                    type="text"
                    className="form-control"
                    value={newComision.descripcion}
                    onChange={(event) => setNewComision({ ...newComision, descripcion: event.target.value })}
                  />
                </div>
                <button type="submit" className="btn btn-primary w-100" disabled={saving}>
                  {saving ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-plus-circle me-2" />}
                  Crear comisión
                </button>
              </form>
            </div>
          </div>

          <div className="admin-insight-panel">
            <div className="admin-kpi">
              <span>Comisiones registradas</span>
              <strong>{comisiones.length}</strong>
            </div>
            <div className="admin-kpi">
              <span>Años con comisiones</span>
              <strong>{years.length}</strong>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4">
      {renderDeleteAlert()}
      <div className="admin-page-head mb-4">
        <div>
          <span className="option-badge badge-teal">Gestión institucional</span>
          <h1 className="admin-page-title">Comisiones creadas</h1>
          <p className="admin-page-subtitle">Materias, profesores y alumnos por grupo.</p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <Link to="/admin/dashboard" className="btn btn-outline-secondary">Panel</Link>
          <Link to="/admin/comisiones" className="btn btn-primary">Nueva comisión</Link>
        </div>
      </div>

      {renderMessages()}

      <div className="admin-panel-grid">
        <div className="admin-sidebar">
          <div className="admin-sidebar-title">Comisiones por año</div>
          {loading ? (
            <div className="admin-empty-state"><div className="spinner-border text-primary" /></div>
          ) : comisiones.length === 0 ? (
            <div className="admin-empty-state">No hay comisiones creadas.</div>
          ) : (
            years.map((year) => (
              <div key={year} className="admin-year">
                <button
                  type="button"
                  className="admin-year-toggle"
                  onClick={() => setExpandedYear(expandedYear === year ? null : year)}
                >
                  <span><i className="bi bi-folder" /> {year}° Año</span>
                  <span className="badge bg-secondary">{comisionesByYear[year].length}</span>
                </button>
                {expandedYear === year && comisionesByYear[year].map((comision) => (
                  <button
                    key={comision.id}
                    type="button"
                    className={`admin-item ${selectedComision?.id === comision.id ? 'active' : ''}`}
                    onClick={() => loadComisionDetail(comision.id)}
                  >
                    <span>{comision.nombre}</span>
                    <span className="chip chip-teal">{comision.materias?.length || 0} mat.</span>
                  </button>
                ))}
              </div>
            ))
          )}
        </div>

        <div className="admin-main">
          {!selectedComision ? (
            <div className="admin-empty-state">
              <i className="bi bi-diagram-3" />
              <h4 className="mt-3">Selecciona una comisión</h4>
              <p className="text-muted mb-0">El detalle aparecerá en este panel.</p>
            </div>
          ) : (
            <>
              <div className="card border-0 shadow-sm mb-3">
                <div className="admin-card-head">
                  <div className="admin-topbar mb-0">
                    <div>
                      <div className="admin-name">{selectedComision.nombre}</div>
                      <div className="admin-meta">
                        {selectedComision.anio}° Año · {selectedComision.turno || 'Turno no definido'}
                      </div>
                    </div>
                    <div className="d-flex gap-2 flex-wrap">
                      <button className="mini-btn" type="button" onClick={() => setEditingComision({ ...selectedComision })}>
                        Editar
                      </button>
                      <button className="btn btn-outline-danger btn-sm" type="button" onClick={() => setDeleteTarget(selectedComision)}>
                        <i className="bi bi-trash me-1" />Eliminar
                      </button>
                    </div>
                  </div>
                </div>
                <div className="admin-card-body">
                  {editingComision?.id === selectedComision.id ? (
                    <form onSubmit={handleUpdateComision}>
                      <div className="row g-3">
                        <div className="col-md-5">
                          <label className="form-label">Nombre</label>
                          <input
                            className="form-control"
                            value={editingComision.nombre}
                            onChange={(event) => setEditingComision({ ...editingComision, nombre: event.target.value })}
                            required
                          />
                        </div>
                        <div className="col-md-3">
                          <label className="form-label">Año</label>
                          <input
                            type="number"
                            className="form-control"
                            min={1}
                            max={7}
                            value={editingComision.anio}
                            onChange={(event) => setEditingComision({ ...editingComision, anio: event.target.value })}
                            required
                          />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label">Turno</label>
                          <select
                            className="form-select"
                            value={editingComision.turno || ''}
                            onChange={(event) => setEditingComision({ ...editingComision, turno: event.target.value })}
                          >
                            <option value="">Sin especificar</option>
                            <option value="Mañana">Mañana</option>
                            <option value="Tarde">Tarde</option>
                            <option value="Noche">Noche</option>
                          </select>
                        </div>
                        <div className="col-12">
                          <label className="form-label">Descripción</label>
                          <input
                            className="form-control"
                            value={editingComision.descripcion || ''}
                            onChange={(event) => setEditingComision({ ...editingComision, descripcion: event.target.value })}
                          />
                        </div>
                      </div>
                      <div className="d-flex gap-2 mt-3">
                        <button type="submit" className="btn btn-primary" disabled={saving}>Guardar cambios</button>
                        <button type="button" className="btn btn-outline-secondary" onClick={() => setEditingComision(null)}>Cancelar</button>
                      </div>
                    </form>
                  ) : (
                    <p className="text-muted mb-0">{selectedComision.descripcion || 'Sin descripción agregada.'}</p>
                  )}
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
                            <small className="d-block text-muted">
                              Prof: {cm.profesor.name} {cm.profesor.surname} · {cm._count?.materiales || 0} materiales
                            </small>
                          </div>
                          <button className="btn btn-outline-danger btn-sm" type="button" onClick={() => setRemoveMateriaTarget(cm)}>
                            <i className="bi bi-x-lg" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted">No hay materias asignadas.</p>
                  )}

                  <form onSubmit={handleAddMateria} className="row g-3 align-items-end">
                    <div className="col-md-5">
                      <label className="form-label small">Materia ({selectedComision.anio}° año)</label>
                      <select
                        className="form-select form-select-sm"
                        value={addMateriaData.materiaId}
                        onChange={(event) => setAddMateriaData({ ...addMateriaData, materiaId: event.target.value })}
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
                        onChange={(event) => setAddMateriaData({ ...addMateriaData, profesorId: event.target.value })}
                        required
                      >
                        <option value="">Seleccionar...</option>
                        {profesores.map((profesor) => (
                          <option key={profesor.id} value={profesor.id}>{profesor.name} {profesor.surname}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-2">
                      <button type="submit" className="btn btn-primary btn-sm w-100" disabled={materiasForComision.length === 0 || profesores.length === 0}>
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
                          <button className="btn btn-outline-danger btn-sm" type="button" onClick={() => setRemoveAlumnoTarget(ac)}>
                            <i className="bi bi-x-lg" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted">No hay alumnos en esta comisión.</p>
                  )}

                  <label className="form-label small">Buscar alumno por nombre o apellido</label>
                  <div className="position-relative">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Escribí al menos 2 caracteres..."
                      value={alumnoQuery}
                      onChange={(event) => handleSearchAlumno(event.target.value)}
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
                            onClick={() => {
                              if (!isAlumnoAssignedToOtherComision(alumno)) handleAddAlumno(alumno.id);
                            }}
                            disabled={isAlumnoAssignedToOtherComision(alumno)}
                          >
                            <strong>{alumno.name} {alumno.surname}</strong>
                            <small className="d-block text-muted">{alumno.email}</small>
                            <small className={`d-block ${getAlumnoComision(alumno) ? 'text-primary' : 'text-muted'}`}>
                              Comisión: {getAlumnoComision(alumno)?.nombre || 'Sin asignar'}
                            </small>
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

      <DeleteConfirm
        show={!!deleteTarget}
        onHide={() => setDeleteTarget(null)}
        onConfirm={handleDeleteComision}
        message="¿Estás seguro de eliminar esta comisión y sus asignaciones?"
        materialTitle={deleteTarget?.nombre}
        confirmText="eliminación"
        buttonTitle="Eliminar"
      />
      <DeleteConfirm
        show={!!removeMateriaTarget}
        onHide={() => setRemoveMateriaTarget(null)}
        onConfirm={handleRemoveMateria}
        message="¿Quitar esta materia de la comisión?"
        materialTitle={removeMateriaTarget?.materia?.nombre}
        confirmText="remoción"
        buttonTitle="Quitar"
      />
      <DeleteConfirm
        show={!!removeAlumnoTarget}
        onHide={() => setRemoveAlumnoTarget(null)}
        onConfirm={handleRemoveAlumno}
        message="¿Quitar este alumno de la comisión?"
        materialTitle={removeAlumnoTarget ? `${removeAlumnoTarget.alumno.name} ${removeAlumnoTarget.alumno.surname}` : ''}
        confirmText="remoción"
        buttonTitle="Quitar"
      />
    </div>
  );
}

export default AdminComisiones;
