import React, { useState, useEffect } from 'react';
import { useAuth } from '../../Contexts/AuthContext';
import { userService, comisionService, materiaService } from '../../Services/api';

export function AdminDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [comisiones, setComisiones] = useState([]);
  const [materias, setMaterias] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // New user form
  const [newUser, setNewUser] = useState({
    name: '', surname: '', email: '', username: '', password: '', role: 'ALUMNO'
  });

  // New comision form
  const [newComision, setNewComision] = useState({ nombre: '', anio: 1, turno: '', descripcion: '' });

  // Add materia to comision
  const [addMateriaData, setAddMateriaData] = useState({ comisionId: '', materiaId: '', profesorId: '' });

  // Assign student
  const [assignData, setAssignData] = useState({ comisionId: '', email: '' });

  // Selected comision detail
  const [selectedComision, setSelectedComision] = useState(null);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await userService.getAll();
      setUsers(Array.isArray(res.data) ? res.data : res.data?.data || []);
    } catch {
      setError('Error al cargar usuarios');
    } finally {
      setLoading(false);
    }
  };

  const loadComisiones = async () => {
    try {
      const res = await comisionService.getAll();
      const data = res.data?.data || res.data || [];
      setComisiones(Array.isArray(data) ? data : []);
    } catch {
      setComisiones([]);
    }
  };

  const loadMaterias = async () => {
    try {
      const res = await materiaService.getAll();
      const data = res.data?.data || res.data || [];
      setMaterias(Array.isArray(data) ? data : []);
    } catch {
      setMaterias([]);
    }
  };

  const loadComisionDetail = async (id) => {
    try {
      const res = await comisionService.getById(id);
      setSelectedComision(res.data);
    } catch {
      setError('Error al cargar detalle de comisión');
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      await userService.create(newUser);
      setSuccess(`Usuario ${newUser.name} ${newUser.surname} creado correctamente`);
      setNewUser({ name: '', surname: '', email: '', username: '', password: '', role: 'ALUMNO' });
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al crear usuario');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!confirm('¿Estás seguro de eliminar este usuario?')) return;
    setError('');
    try {
      await userService.delete(userId);
      setSuccess('Usuario eliminado');
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al eliminar usuario');
    }
  };

  const handleCreateComision = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      await comisionService.create({ ...newComision, anio: Number(newComision.anio) });
      setSuccess('Comisión creada correctamente');
      setNewComision({ nombre: '', anio: 1, turno: '', descripcion: '' });
      loadComisiones();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al crear comisión');
    }
  };

  const handleDeleteComision = async (id) => {
    if (!confirm('¿Eliminar esta comisión y todo su contenido?')) return;
    setError('');
    try {
      await comisionService.delete(id);
      setSuccess('Comisión eliminada');
      setSelectedComision(null);
      loadComisiones();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al eliminar comisión');
    }
  };

  const handleAddMateria = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      await comisionService.addMateria(
        Number(addMateriaData.comisionId),
        Number(addMateriaData.materiaId),
        Number(addMateriaData.profesorId)
      );
      setSuccess('Materia asignada a la comisión');
      setAddMateriaData({ comisionId: '', materiaId: '', profesorId: '' });
      loadComisiones();
      if (selectedComision) loadComisionDetail(selectedComision.id);
    } catch (err) {
      setError(err.response?.data?.message || 'Error al asignar materia');
    }
  };

  const handleRemoveMateria = async (comisionMateriaId) => {
    if (!confirm('¿Quitar esta materia de la comisión?')) return;
    try {
      await comisionService.removeMateria(comisionMateriaId);
      setSuccess('Materia quitada de la comisión');
      if (selectedComision) loadComisionDetail(selectedComision.id);
      loadComisiones();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al quitar materia');
    }
  };

  const handleAssignStudent = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      await comisionService.addAlumno(Number(assignData.comisionId), assignData.email);
      setSuccess('Alumno asignado a la comisión');
      setAssignData({ comisionId: '', email: '' });
      if (selectedComision) loadComisionDetail(selectedComision.id);
    } catch (err) {
      setError(err.response?.data?.message || 'Error al asignar alumno');
    }
  };

  const handleRemoveAlumno = async (comisionId, alumnoId) => {
    if (!confirm('¿Quitar este alumno de la comisión?')) return;
    try {
      await comisionService.removeAlumno(comisionId, alumnoId);
      setSuccess('Alumno removido');
      if (selectedComision) loadComisionDetail(selectedComision.id);
    } catch (err) {
      setError(err.response?.data?.message || 'Error al quitar alumno');
    }
  };

  const alumnos = users.filter(u => u.role === 'ALUMNO');
  const profesores = users.filter(u => u.role === 'PROFESOR');

  return (
    <div className="container py-4">
      <h2 className="mb-4">
        <i className="bi bi-shield-lock me-2"></i>
        Hola {user?.name}
      </h2>

      {error && (
        <div className="alert alert-danger alert-dismissible fade show">
          {error}
          <button type="button" className="btn-close" onClick={() => setError('')}></button>
        </div>
      )}
      {success && (
        <div className="alert alert-success alert-dismissible fade show">
          {success}
          <button type="button" className="btn-close" onClick={() => setSuccess('')}></button>
        </div>
      )}

      {/* Stats */}
      <div className="row g-3 mb-4">
        <div className="col-md-3">
          <div className="card border-0 shadow-sm">
            <div className="card-body text-center">
              <i className="bi bi-people fs-1 text-primary"></i>
              <h3 className="mt-2">{users.length}</h3>
              <p className="text-muted mb-0">Usuarios</p>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card border-0 shadow-sm">
            <div className="card-body text-center">
              <i className="bi bi-person-workspace fs-1" style={{ color: 'var(--primary-color)' }}></i>
              <h3 className="mt-2">{profesores.length}</h3>
              <p className="text-muted mb-0">Profesores</p>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card border-0 shadow-sm">
            <div className="card-body text-center">
              <i className="bi bi-mortarboard fs-1 text-info"></i>
              <h3 className="mt-2">{alumnos.length}</h3>
              <p className="text-muted mb-0">Alumnos</p>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card border-0 shadow-sm">
            <div className="card-body text-center">
              <i className="bi bi-collection fs-1 text-success"></i>
              <h3 className="mt-2">{comisiones.length}</h3>
              <p className="text-muted mb-0">Comisiones</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <ul className="nav nav-tabs mb-4">
        <li className="nav-item">
          <button className={`nav-link ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}>
            <i className="bi bi-people me-1"></i> Usuarios
          </button>
        </li>
        <li className="nav-item">
          <button className={`nav-link ${activeTab === 'create' ? 'active' : ''}`}
            onClick={() => setActiveTab('create')}>
            <i className="bi bi-person-plus me-1"></i> Crear Usuario
          </button>
        </li>
        <li className="nav-item">
          <button className={`nav-link ${activeTab === 'comisiones' ? 'active' : ''}`}
            onClick={() => { setActiveTab('comisiones'); loadComisiones(); loadMaterias(); loadUsers(); }}>
            <i className="bi bi-collection me-1"></i> Comisiones
          </button>
        </li>
      </ul>

      {/* ====== Tab: Users list ====== */}
      {activeTab === 'users' && (
        <div className="card border-0 shadow-sm">
          <div className="card-header bg-white d-flex justify-content-between align-items-center">
            <h5 className="mb-0">Lista de Usuarios</h5>
            <button className="btn btn-outline-secondary btn-sm" onClick={loadUsers}>
              <i className="bi bi-arrow-clockwise me-1"></i> Actualizar
            </button>
          </div>
          <div className="card-body p-0">
            {loading ? (
              <div className="text-center py-4"><div className="spinner-border text-primary"></div></div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover mb-0">
                  <thead className="table-light">
                    <tr><th>ID</th><th>Nombre</th><th>Email</th><th>Usuario</th><th>Rol</th><th>Acciones</th></tr>
                  </thead>
                  <tbody>
                    {users.map(u => (
                      <tr key={u.id}>
                        <td>{u.id}</td>
                        <td>{u.name} {u.surname}</td>
                        <td>{u.email}</td>
                        <td>{u.username}</td>
                        <td>
                          <span className={`badge ${u.role === 'ADMIN' ? 'bg-danger' : u.role === 'PROFESOR' ? 'bg-warning text-dark' : 'bg-info text-dark'}`}>
                            {u.role}
                          </span>
                        </td>
                        <td>
                          {u.role !== 'ADMIN' && (
                            <button className="btn btn-outline-danger btn-sm" onClick={() => handleDeleteUser(u.id)}>
                              <i className="bi bi-trash"></i>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {users.length === 0 && (
                      <tr><td colSpan="6" className="text-center text-muted py-4">No hay usuarios registrados</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====== Tab: Create user ====== */}
      {activeTab === 'create' && (
        <div className="card border-0 shadow-sm">
          <div className="card-header bg-white"><h5 className="mb-0">Crear Nuevo Usuario</h5></div>
          <div className="card-body">
            <form onSubmit={handleCreateUser}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Nombre</label>
                  <input type="text" className="form-control" value={newUser.name}
                    onChange={e => setNewUser({...newUser, name: e.target.value})} required />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Apellido</label>
                  <input type="text" className="form-control" value={newUser.surname}
                    onChange={e => setNewUser({...newUser, surname: e.target.value})} required />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-control" value={newUser.email}
                    onChange={e => setNewUser({...newUser, email: e.target.value})} required />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Nombre de Usuario</label>
                  <input type="text" className="form-control" value={newUser.username}
                    onChange={e => setNewUser({...newUser, username: e.target.value})} required minLength={3} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Contraseña</label>
                  <input type="password" className="form-control" value={newUser.password}
                    onChange={e => setNewUser({...newUser, password: e.target.value})} required minLength={8}
                    placeholder="Mínimo 8 caracteres, 1 mayúscula, 1 número" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Rol</label>
                  <select className="form-select" value={newUser.role}
                    onChange={e => setNewUser({...newUser, role: e.target.value})}>
                    <option value="ALUMNO">Alumno</option>
                    <option value="PROFESOR">Profesor</option>
                    <option value="ADMIN">Administrador</option>
                  </select>
                </div>
              </div>
              <button type="submit" className="btn btn-primary mt-4">
                <i className="bi bi-person-plus me-2"></i>Crear Usuario
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ====== Tab: Comisiones ====== */}
      {activeTab === 'comisiones' && (
        <div className="row g-4">
          {/* Left column: Create + list */}
          <div className="col-lg-5">
            {/* Create comision */}
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-header bg-white"><h5 className="mb-0">Nueva Comisión</h5></div>
              <div className="card-body">
                <form onSubmit={handleCreateComision}>
                  <div className="mb-2">
                    <label className="form-label">Nombre</label>
                    <input type="text" className="form-control" placeholder='Ej: "1°A", "3°B"'
                      value={newComision.nombre} onChange={e => setNewComision({...newComision, nombre: e.target.value})} required />
                  </div>
                  <div className="row g-2 mb-2">
                    <div className="col-6">
                      <label className="form-label">Año</label>
                      <input type="number" className="form-control" min={1} max={7}
                        value={newComision.anio} onChange={e => setNewComision({...newComision, anio: e.target.value})} required />
                    </div>
                    <div className="col-6">
                      <label className="form-label">Turno</label>
                      <select className="form-select" value={newComision.turno}
                        onChange={e => setNewComision({...newComision, turno: e.target.value})}>
                        <option value="">Sin especificar</option>
                        <option value="Mañana">Mañana</option>
                        <option value="Tarde">Tarde</option>
                        <option value="Noche">Noche</option>
                      </select>
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary w-100 mt-2">
                    <i className="bi bi-plus-circle me-2"></i>Crear Comisión
                  </button>
                </form>
              </div>
            </div>

            {/* Comisiones list */}
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white d-flex justify-content-between align-items-center">
                <h5 className="mb-0">Comisiones</h5>
                <button className="btn btn-outline-secondary btn-sm" onClick={loadComisiones}>
                  <i className="bi bi-arrow-clockwise"></i>
                </button>
              </div>
              <div className="list-group list-group-flush" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                {comisiones.length === 0 && (
                  <div className="list-group-item text-center text-muted py-3">No hay comisiones creadas</div>
                )}
                {comisiones.map(c => (
                  <button key={c.id}
                    className={`list-group-item list-group-item-action ${selectedComision?.id === c.id ? 'active' : ''}`}
                    onClick={() => loadComisionDetail(c.id)}>
                    <div className="d-flex justify-content-between align-items-center">
                      <div>
                        <strong>{c.nombre}</strong>
                        <small className="d-block text-muted">{c.anio}° año {c.turno ? `- ${c.turno}` : ''}</small>
                      </div>
                      <div className="text-end">
                        <span className="badge bg-secondary me-1">{c.materias?.length || 0} mat.</span>
                        <span className="badge bg-info text-dark">{c._count?.alumnos || 0} al.</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right column: Comision detail */}
          <div className="col-lg-7">
            {!selectedComision ? (
              <div className="card border-0 shadow-sm">
                <div className="card-body text-center text-muted py-5">
                  <i className="bi bi-arrow-left-circle fs-1 d-block mb-3"></i>
                  Seleccioná una comisión para ver su detalle
                </div>
              </div>
            ) : (
              <>
                {/* Comision header */}
                <div className="card border-0 shadow-sm mb-3">
                  <div className="card-header bg-white d-flex justify-content-between align-items-center">
                    <div>
                      <h5 className="mb-0">{selectedComision.nombre}</h5>
                      <small className="text-muted">{selectedComision.anio}° año {selectedComision.turno ? `- ${selectedComision.turno}` : ''}</small>
                    </div>
                    <button className="btn btn-outline-danger btn-sm" onClick={() => handleDeleteComision(selectedComision.id)}>
                      <i className="bi bi-trash me-1"></i>Eliminar
                    </button>
                  </div>
                </div>

                {/* Materias in comision */}
                <div className="card border-0 shadow-sm mb-3">
                  <div className="card-header bg-white"><h6 className="mb-0">Materias</h6></div>
                  <div className="card-body">
                    {selectedComision.materias?.length > 0 ? (
                      <div className="list-group list-group-flush">
                        {selectedComision.materias.map(cm => (
                          <div key={cm.id} className="list-group-item d-flex justify-content-between align-items-center px-0">
                            <div>
                              <strong>{cm.materia.nombre}</strong>
                              <small className="d-block text-muted">
                                Prof: {cm.profesor.name} {cm.profesor.surname} — {cm._count?.materiales || 0} material(es)
                              </small>
                            </div>
                            <button className="btn btn-outline-danger btn-sm" onClick={() => handleRemoveMateria(cm.id)}>
                              <i className="bi bi-x-lg"></i>
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted mb-0">No hay materias asignadas a esta comisión.</p>
                    )}

                    <hr />
                    <form onSubmit={handleAddMateria} className="row g-2 align-items-end">
                      <input type="hidden" value={selectedComision.id} />
                      <div className="col-md-5">
                        <label className="form-label small">Materia</label>
                        <select className="form-select form-select-sm"
                          value={addMateriaData.materiaId}
                          onChange={e => setAddMateriaData({...addMateriaData, comisionId: selectedComision.id, materiaId: e.target.value})} required>
                          <option value="">Seleccionar...</option>
                          {materias.map(m => (
                            <option key={m.id} value={m.id}>{m.nombre}</option>
                          ))}
                        </select>
                      </div>
                      <div className="col-md-5">
                        <label className="form-label small">Profesor</label>
                        <select className="form-select form-select-sm"
                          value={addMateriaData.profesorId}
                          onChange={e => setAddMateriaData({...addMateriaData, comisionId: selectedComision.id, profesorId: e.target.value})} required>
                          <option value="">Seleccionar...</option>
                          {profesores.map(p => (
                            <option key={p.id} value={p.id}>{p.name} {p.surname}</option>
                          ))}
                        </select>
                      </div>
                      <div className="col-md-2">
                        <button type="submit" className="btn btn-primary btn-sm w-100">
                          <i className="bi bi-plus"></i>
                        </button>
                      </div>
                    </form>
                  </div>
                </div>

                {/* Alumnos in comision */}
                <div className="card border-0 shadow-sm">
                  <div className="card-header bg-white"><h6 className="mb-0">Alumnos</h6></div>
                  <div className="card-body">
                    {selectedComision.alumnos?.length > 0 ? (
                      <div className="list-group list-group-flush">
                        {selectedComision.alumnos.map(ac => (
                          <div key={ac.id} className="list-group-item d-flex justify-content-between align-items-center px-0">
                            <div>
                              <strong>{ac.alumno.name} {ac.alumno.surname}</strong>
                              <small className="d-block text-muted">{ac.alumno.email}</small>
                            </div>
                            <button className="btn btn-outline-danger btn-sm"
                              onClick={() => handleRemoveAlumno(selectedComision.id, ac.alumno.id)}>
                              <i className="bi bi-x-lg"></i>
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted mb-0">No hay alumnos en esta comisión.</p>
                    )}

                    <hr />
                    <form onSubmit={handleAssignStudent} className="row g-2 align-items-end">
                      <input type="hidden" value={selectedComision.id} />
                      <div className="col-md-9">
                        <label className="form-label small">Email del alumno</label>
                        <input type="email" className="form-control form-control-sm" placeholder="alumno@email.com"
                          value={assignData.email}
                          onChange={e => setAssignData({ comisionId: selectedComision.id, email: e.target.value })} required />
                      </div>
                      <div className="col-md-3">
                        <button type="submit" className="btn btn-primary btn-sm w-100">
                          <i className="bi bi-person-plus me-1"></i>Agregar
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
