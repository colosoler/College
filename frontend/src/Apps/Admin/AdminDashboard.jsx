import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../Contexts/AuthContext';
import { userService, comisionService, materiaService } from '../../Services/api';
import { Alert } from '../../Components/Alert';

export function AdminDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [comisiones, setComisiones] = useState([]);
  const [materias, setMaterias] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteAlert, setDeleteAlert] = useState({ show: false, message: '', variant: 'success' });

  // New user form
  const [newUser, setNewUser] = useState({
    name: '', surname: '', email: '', username: '', password: '', role: 'ALUMNO'
  });

  // Edit user
  const [editingUser, setEditingUser] = useState(null);

  // User search
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');

  // Materias
  const [newMateria, setNewMateria] = useState({ nombre: '', anio: 1, descripcion: '' });
  const [editingMateria, setEditingMateria] = useState(null);

  // Comisiones
  const [newComision, setNewComision] = useState({ nombre: '', anio: 1, turno: '', descripcion: '' });
  const [selectedComision, setSelectedComision] = useState(null);
  const [expandedYear, setExpandedYear] = useState(null);
  const [editingComision, setEditingComision] = useState(null);

  // Add materia to comision
  const [addMateriaData, setAddMateriaData] = useState({ materiaId: '', profesorId: '' });

  // Alumno search
  const [alumnoQuery, setAlumnoQuery] = useState('');
  const [alumnoResults, setAlumnoResults] = useState([]);
  const [alumnoSearching, setAlumnoSearching] = useState(false);
  const searchTimeout = useRef(null);

  useEffect(() => {
    loadUsers();
    loadMaterias();
    loadComisiones();
  }, []);

  // ==================== LOADERS ====================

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
      const data = res.data?.materias || res.data?.data || res.data || [];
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

  // ==================== USER HANDLERS ====================

  const showDeleteAlert = (message, variant = 'success') => {
    setDeleteAlert({ show: true, message, variant });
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
    setError(''); setSuccess('');
    try {
      await userService.delete(userId);
      showDeleteAlert('Usuario eliminado correctamente');
      loadUsers();
    } catch (err) {
      showDeleteAlert(err.response?.data?.message || 'Error al eliminar usuario', 'danger');
    }
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    setError(''); setSuccess('');
    try {
      const updateData = {
        name: editingUser.name,
        surname: editingUser.surname,
        email: editingUser.email,
        username: editingUser.username,
        role: editingUser.role
      };
      await userService.update(editingUser.id, updateData);
      setSuccess(`Usuario ${editingUser.name} ${editingUser.surname} actualizado`);
      setEditingUser(null);
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al actualizar usuario');
    }
  };

  // ==================== MATERIA HANDLERS ====================

  const handleCreateMateria = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      await materiaService.create({ nombre: newMateria.nombre, anio: Number(newMateria.anio), descripcion: newMateria.descripcion || undefined });
      setSuccess('Materia creada correctamente');
      setNewMateria({ nombre: '', anio: 1, descripcion: '' });
      loadMaterias();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al crear materia');
    }
  };

  const handleUpdateMateria = async (e) => {
    e.preventDefault();
    if (!editingMateria) return;
    setError(''); setSuccess('');
    try {
      await materiaService.update(editingMateria.id, {
        nombre: editingMateria.nombre,
        anio: Number(editingMateria.anio),
        descripcion: editingMateria.descripcion || undefined
      });
      setSuccess('Materia actualizada');
      setEditingMateria(null);
      loadMaterias();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al actualizar materia');
    }
  };

  const handleDeleteMateria = async (id) => {
    if (!confirm('¿Eliminar esta materia?')) return;
    setError(''); setSuccess('');
    try {
      await materiaService.delete(id);
      showDeleteAlert('Materia eliminada correctamente');
      loadMaterias();
    } catch (err) {
      showDeleteAlert(err.response?.data?.message || 'Error al eliminar materia', 'danger');
    }
  };

  // ==================== COMISION HANDLERS ====================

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

  const handleUpdateComision = async (e) => {
    e.preventDefault();
    if (!editingComision) return;
    setError(''); setSuccess('');
    try {
      await comisionService.update(editingComision.id, {
        nombre: editingComision.nombre,
        anio: Number(editingComision.anio),
        turno: editingComision.turno || undefined,
        descripcion: editingComision.descripcion || undefined
      });
      setSuccess('Comisión actualizada');
      setEditingComision(null);
      loadComisiones();
      if (selectedComision?.id === editingComision.id) {
        loadComisionDetail(editingComision.id);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error al actualizar comisión');
    }
  };

  const handleDeleteComision = async (id) => {
    if (!confirm('¿Eliminar esta comisión y todo su contenido?')) return;
    setError('');
    try {
      await comisionService.delete(id);
      showDeleteAlert('Comisión eliminada correctamente');
      setSuccess('');
      if (selectedComision?.id === id) setSelectedComision(null);
      loadComisiones();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al eliminar comisión');
    }
  };

  // ==================== COMISION-MATERIA HANDLERS ====================

  const handleAddMateria = async (e) => {
    e.preventDefault();
    if (!selectedComision) return;
    setError(''); setSuccess('');
    try {
      await comisionService.addMateria(
        selectedComision.id,
        Number(addMateriaData.materiaId),
        Number(addMateriaData.profesorId)
      );
      setSuccess('Materia asignada a la comisión');
      setAddMateriaData({ materiaId: '', profesorId: '' });
      loadComisionDetail(selectedComision.id);
      loadComisiones();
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

  // ==================== ALUMNO HANDLERS ====================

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
    setError(''); setSuccess('');
    try {
      await comisionService.addAlumno(selectedComision.id, alumnoId);
      setSuccess('Alumno asignado a la comisión');
      setAlumnoQuery('');
      setAlumnoResults([]);
      loadComisionDetail(selectedComision.id);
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

  // ==================== DERIVED DATA ====================

  const profesores = users.filter(u => u.role === 'PROFESOR');
  const alumnos = users.filter(u => u.role === 'ALUMNO');
  const getAlumnoComision = (alumno) => alumno.inscripciones?.[0]?.comision || null;
  const isAlumnoAssignedToOtherComision = (alumno) => {
    const comision = getAlumnoComision(alumno);
    return Boolean(comision && comision.id !== selectedComision?.id);
  };

  // Filter users by search and role
  const filteredUsers = users.filter(u => {
    const matchesSearch = !userSearch || 
      `${u.name} ${u.surname}`.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email?.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.username?.toLowerCase().includes(userSearch.toLowerCase());
    const matchesRole = !userRoleFilter || u.role === userRoleFilter;
    return matchesSearch && matchesRole;
  });

  // Group materias by year
  const materiasByYear = materias.reduce((acc, m) => {
    const y = m.anio || 1;
    if (!acc[y]) acc[y] = [];
    acc[y].push(m);
    return acc;
  }, {});

  // Group comisiones by year
  const comisionesByYear = comisiones.reduce((acc, c) => {
    const y = c.anio || 1;
    if (!acc[y]) acc[y] = [];
    acc[y].push(c);
    return acc;
  }, {});

  // Filter materias for selected comision's year
  const materiasForComision = selectedComision
    ? materias.filter(m => m.anio === selectedComision.anio)
    : [];

  return (
    <div className="container py-4">
      <Alert
        show={deleteAlert.show}
        message={deleteAlert.message}
        variant={deleteAlert.variant}
        onClose={() => setDeleteAlert((prev) => ({ ...prev, show: false }))}
      />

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

      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <Link to="/admin/materias/listado" className="card h-100 border-0 shadow-sm text-decoration-none text-dark">
            <div className="card-body">
              <h5 className="card-title">Gestión de Materias</h5>
              <p className="card-text text-muted">Crear, editar y revisar materias desde un espacio dedicado.</p>
            </div>
          </Link>
        </div>
        <div className="col-md-4">
          <Link to="/admin/materiales" className="card h-100 border-0 shadow-sm text-decoration-none text-dark">
            <div className="card-body">
              <h5 className="card-title">Buscar Materiales</h5>
              <p className="card-text text-muted">Revisá y buscá todos los materiales subidos por usuarios.</p>
            </div>
          </Link>
        </div>
        <div className="col-md-4">
          <Link to="/admin/comisiones/listado" className="card h-100 border-0 shadow-sm text-decoration-none text-dark">
            <div className="card-body">
              <h5 className="card-title">Gestión de Comisiones</h5>
              <p className="card-text text-muted">Crear comisiones y asignar materias/alumnos en pantalla separada.</p>
            </div>
          </Link>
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
      </ul>

      {/* ====== Tab: Users list ====== */}
      {activeTab === 'users' && (
        <div>
          {/* Edit user modal */}
          {editingUser && (
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-header bg-white d-flex justify-content-between align-items-center">
                <h5 className="mb-0">Editar Usuario</h5>
                <button className="btn btn-outline-secondary btn-sm" onClick={() => setEditingUser(null)}>
                  <i className="bi bi-x-lg"></i>
                </button>
              </div>
              <div className="card-body">
                <form onSubmit={handleUpdateUser}>
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label">Nombre</label>
                      <input type="text" className="form-control" value={editingUser.name}
                        onChange={e => setEditingUser({...editingUser, name: e.target.value})} required />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Apellido</label>
                      <input type="text" className="form-control" value={editingUser.surname}
                        onChange={e => setEditingUser({...editingUser, surname: e.target.value})} required />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Rol</label>
                      <select className="form-select" value={editingUser.role}
                        onChange={e => setEditingUser({...editingUser, role: e.target.value})}>
                        <option value="ALUMNO">Alumno</option>
                        <option value="PROFESOR">Profesor</option>
                        <option value="ADMIN">Administrador</option>
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Email</label>
                      <input type="email" className="form-control" value={editingUser.email}
                        onChange={e => setEditingUser({...editingUser, email: e.target.value})} required />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Usuario</label>
                      <input type="text" className="form-control" value={editingUser.username}
                        onChange={e => setEditingUser({...editingUser, username: e.target.value})} required />
                    </div>
                    <div className="col-md-4 d-flex align-items-end">
                      <button type="submit" className="btn btn-primary w-100">
                        <i className="bi bi-check-lg me-2"></i>Guardar
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Search bar + filters */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body">
              <div className="row g-2 align-items-center">
                <div className="col-md-6">
                  <div className="input-group">
                    <span className="input-group-text bg-white"><i className="bi bi-search"></i></span>
                    <input type="text" className="form-control" placeholder="Buscar por nombre, email o usuario..."
                      value={userSearch} onChange={e => setUserSearch(e.target.value)} />
                    {userSearch && (
                      <button className="btn btn-outline-secondary" onClick={() => setUserSearch('')}>
                        <i className="bi bi-x-lg"></i>
                      </button>
                    )}
                  </div>
                </div>
                <div className="col-md-3">
                  <select className="form-select" value={userRoleFilter}
                    onChange={e => setUserRoleFilter(e.target.value)}>
                    <option value="">Todos los roles</option>
                    <option value="ALUMNO">Alumnos</option>
                    <option value="PROFESOR">Profesores</option>
                    <option value="ADMIN">Administradores</option>
                  </select>
                </div>
                <div className="col-md-3 text-end">
                  <button className="btn btn-outline-secondary btn-sm" onClick={loadUsers}>
                    <i className="bi bi-arrow-clockwise me-1"></i> Actualizar
                  </button>
                  <span className="ms-2 text-muted small">{filteredUsers.length} de {users.length}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Users cards grid */}
          {loading ? (
            <div className="text-center py-4"><div className="spinner-border text-primary"></div></div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center text-muted py-5">
              <i className="bi bi-person-x fs-1 d-block mb-2"></i>
              {userSearch || userRoleFilter ? 'No se encontraron usuarios con esos filtros' : 'No hay usuarios registrados'}
            </div>
          ) : (
            <div className="row g-3">
              {filteredUsers.map(u => (
                <div key={u.id} className="col-md-6 col-lg-4">
                  <div className="card border-0 shadow-sm h-100">
                    <div className="card-body">
                      <div className="d-flex justify-content-between align-items-start mb-2">
                        <div>
                          <h6 className="mb-0">{u.name} {u.surname}</h6>
                          <small className="text-muted">@{u.username}</small>
                        </div>
                        <span className={`badge ${u.role === 'ADMIN' ? 'bg-danger' : u.role === 'PROFESOR' ? 'bg-warning text-dark' : 'bg-info text-dark'}`}>
                          {u.role}
                        </span>
                      </div>
                      <p className="text-muted small mb-2">
                        <i className="bi bi-envelope me-1"></i>{u.email}
                      </p>
                    </div>
                    <div className="card-footer bg-white border-top-0 pt-0">
                      <div className="d-flex gap-2">
                        <button className="btn btn-outline-primary btn-sm flex-grow-1"
                          onClick={() => setEditingUser({ ...u })}>
                          <i className="bi bi-pencil me-1"></i>Editar
                        </button>
                        {u.role !== 'ADMIN' && (
                          <button className="btn btn-outline-danger btn-sm"
                            onClick={() => handleDeleteUser(u.id)}>
                            <i className="bi bi-trash"></i>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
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

      {/* ====== Tab: Materias ====== */}
      {activeTab === 'materias' && (
        <div className="row g-4">
          {/* Create materia form */}
          <div className="col-lg-4">
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white">
                <h5 className="mb-0">{editingMateria ? 'Editar Materia' : 'Nueva Materia'}</h5>
              </div>
              <div className="card-body">
                <form onSubmit={editingMateria ? handleUpdateMateria : handleCreateMateria}>
                  <div className="mb-3">
                    <label className="form-label">Nombre</label>
                    <input type="text" className="form-control"
                      value={editingMateria ? editingMateria.nombre : newMateria.nombre}
                      onChange={e => editingMateria
                        ? setEditingMateria({...editingMateria, nombre: e.target.value})
                        : setNewMateria({...newMateria, nombre: e.target.value})} required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Año</label>
                    <input type="number" className="form-control" min={1} max={7}
                      value={editingMateria ? editingMateria.anio : newMateria.anio}
                      onChange={e => editingMateria
                        ? setEditingMateria({...editingMateria, anio: e.target.value})
                        : setNewMateria({...newMateria, anio: e.target.value})} required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Descripción <small className="text-muted">(opcional)</small></label>
                    <input type="text" className="form-control"
                      value={editingMateria ? (editingMateria.descripcion || '') : newMateria.descripcion}
                      onChange={e => editingMateria
                        ? setEditingMateria({...editingMateria, descripcion: e.target.value})
                        : setNewMateria({...newMateria, descripcion: e.target.value})} />
                  </div>
                  <div className="d-flex gap-2">
                    <button type="submit" className="btn btn-primary flex-grow-1">
                      <i className={`bi ${editingMateria ? 'bi-check-lg' : 'bi-plus-circle'} me-2`}></i>
                      {editingMateria ? 'Guardar' : 'Crear Materia'}
                    </button>
                    {editingMateria && (
                      <button type="button" className="btn btn-outline-secondary" onClick={() => setEditingMateria(null)}>
                        Cancelar
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>
          </div>

          {/* Materias list grouped by year */}
          <div className="col-lg-8">
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white d-flex justify-content-between align-items-center">
                <h5 className="mb-0">Materias</h5>
                <button className="btn btn-outline-secondary btn-sm" onClick={loadMaterias}>
                  <i className="bi bi-arrow-clockwise"></i>
                </button>
              </div>
              <div className="card-body">
                {materias.length === 0 ? (
                  <p className="text-muted text-center py-3">No hay materias creadas</p>
                ) : (
                  Object.keys(materiasByYear).sort((a, b) => a - b).map(year => (
                    <div key={year} className="mb-3">
                      <h6 className="text-muted border-bottom pb-2">
                        <i className="bi bi-mortarboard me-2"></i>{year}° Año
                        <span className="badge bg-secondary ms-2">{materiasByYear[year].length}</span>
                      </h6>
                      <div className="list-group list-group-flush">
                        {materiasByYear[year].map(m => (
                          <div key={m.id} className="list-group-item d-flex justify-content-between align-items-center px-2">
                            <div>
                              <strong>{m.nombre}</strong>
                              {m.descripcion && <small className="d-block text-muted">{m.descripcion}</small>}
                            </div>
                            <div className="btn-group btn-group-sm">
                              <button className="btn btn-outline-primary" onClick={() => setEditingMateria({ ...m })}>
                                <i className="bi bi-pencil"></i>
                              </button>
                              <button className="btn btn-outline-danger" onClick={() => handleDeleteMateria(m.id)}>
                                <i className="bi bi-trash"></i>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====== Tab: Comisiones ====== */}
      {activeTab === 'comisiones' && (
        <div className="row g-4">
          {/* Left column: Create + year folders */}
          <div className="col-lg-5">
            {/* Create comision */}
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-header bg-white">
                <h5 className="mb-0">{editingComision ? 'Editar Comisión' : 'Nueva Comisión'}</h5>
              </div>
              <div className="card-body">
                <form onSubmit={editingComision ? handleUpdateComision : handleCreateComision}>
                  <div className="mb-2">
                    <label className="form-label">Nombre</label>
                    <input type="text" className="form-control" placeholder='Ej: "1°A", "3°B"'
                      value={editingComision ? editingComision.nombre : newComision.nombre}
                      onChange={e => editingComision
                        ? setEditingComision({...editingComision, nombre: e.target.value})
                        : setNewComision({...newComision, nombre: e.target.value})} required />
                  </div>
                  <div className="row g-2 mb-2">
                    <div className="col-6">
                      <label className="form-label">Año</label>
                      <input type="number" className="form-control" min={1} max={7}
                        value={editingComision ? editingComision.anio : newComision.anio}
                        onChange={e => editingComision
                          ? setEditingComision({...editingComision, anio: e.target.value})
                          : setNewComision({...newComision, anio: e.target.value})} required />
                    </div>
                    <div className="col-6">
                      <label className="form-label">Turno</label>
                      <select className="form-select"
                        value={editingComision ? (editingComision.turno || '') : newComision.turno}
                        onChange={e => editingComision
                          ? setEditingComision({...editingComision, turno: e.target.value})
                          : setNewComision({...newComision, turno: e.target.value})}>
                        <option value="">Sin especificar</option>
                        <option value="Mañana">Mañana</option>
                        <option value="Tarde">Tarde</option>
                        <option value="Noche">Noche</option>
                      </select>
                    </div>
                  </div>
                  <div className="d-flex gap-2 mt-3">
                    <button type="submit" className="btn btn-primary flex-grow-1">
                      <i className={`bi ${editingComision ? 'bi-check-lg' : 'bi-plus-circle'} me-2`}></i>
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

            {/* Comisiones by year (accordion) */}
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white d-flex justify-content-between align-items-center">
                <h5 className="mb-0">Comisiones por Año</h5>
                <button className="btn btn-outline-secondary btn-sm" onClick={loadComisiones}>
                  <i className="bi bi-arrow-clockwise"></i>
                </button>
              </div>
              <div className="card-body p-0">
                {comisiones.length === 0 ? (
                  <div className="text-center text-muted py-4">No hay comisiones creadas</div>
                ) : (
                  <div className="accordion accordion-flush" id="comisionesAccordion">
                    {Object.keys(comisionesByYear).sort((a, b) => a - b).map(year => (
                      <div key={year} className="accordion-item">
                        <h2 className="accordion-header">
                          <button
                            className={`accordion-button ${expandedYear === year ? '' : 'collapsed'}`}
                            type="button"
                            onClick={() => setExpandedYear(expandedYear === year ? null : year)}>
                            <i className="bi bi-folder me-2"></i>
                            {year}° Año
                            <span className="badge bg-secondary ms-2">{comisionesByYear[year].length}</span>
                          </button>
                        </h2>
                        <div className={`accordion-collapse collapse ${expandedYear === year ? 'show' : ''}`}>
                          <div className="list-group list-group-flush">
                            {comisionesByYear[year].map(c => (
                              <div key={c.id}
                                className={`list-group-item list-group-item-action ${selectedComision?.id === c.id ? 'active' : ''}`}
                                style={{ cursor: 'pointer' }}
                                onClick={() => { loadComisionDetail(c.id); loadMaterias(); }}>
                                <div className="d-flex justify-content-between align-items-center">
                                  <div>
                                    <strong>{c.nombre}</strong>
                                    <small className="d-block" style={{ opacity: 0.75 }}>
                                      {c.turno ? `Turno ${c.turno}` : 'Sin turno'}
                                    </small>
                                  </div>
                                  <div className="d-flex align-items-center gap-1">
                                    <span className="badge bg-secondary">{c.materias?.length || 0} mat.</span>
                                    <span className="badge bg-info text-dark">{c._count?.alumnos || 0} al.</span>
                                    <button className="btn btn-outline-primary btn-sm ms-1" title="Editar"
                                      onClick={(e) => { e.stopPropagation(); setEditingComision({ ...c }); }}>
                                      <i className="bi bi-pencil"></i>
                                    </button>
                                    <button className="btn btn-outline-danger btn-sm" title="Eliminar"
                                      onClick={(e) => { e.stopPropagation(); handleDeleteComision(c.id); }}>
                                      <i className="bi bi-trash"></i>
                                    </button>
                                  </div>
                                </div>
                              </div>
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
                    <div className="d-flex gap-2">
                      <button className="btn btn-outline-primary btn-sm"
                        onClick={() => setEditingComision({ ...selectedComision })}>
                        <i className="bi bi-pencil me-1"></i>Editar
                      </button>
                      <button className="btn btn-outline-danger btn-sm"
                        onClick={() => handleDeleteComision(selectedComision.id)}>
                        <i className="bi bi-trash me-1"></i>Eliminar
                      </button>
                    </div>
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
                      <div className="col-md-5">
                        <label className="form-label small">Materia ({selectedComision.anio}° año)</label>
                        <select className="form-select form-select-sm"
                          value={addMateriaData.materiaId}
                          onChange={e => setAddMateriaData({...addMateriaData, materiaId: e.target.value})} required>
                          <option value="">Seleccionar...</option>
                          {materiasForComision.map(m => (
                            <option key={m.id} value={m.id}>{m.nombre}</option>
                          ))}
                        </select>
                      </div>
                      <div className="col-md-5">
                        <label className="form-label small">Profesor</label>
                        <select className="form-select form-select-sm"
                          value={addMateriaData.profesorId}
                          onChange={e => setAddMateriaData({...addMateriaData, profesorId: e.target.value})} required>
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
                    <label className="form-label small">Buscar alumno por nombre o apellido</label>
                    <div className="position-relative">
                      <input type="text" className="form-control form-control-sm"
                        placeholder="Escribí al menos 2 caracteres..."
                        value={alumnoQuery}
                        onChange={e => handleSearchAlumno(e.target.value)} />
                      {alumnoSearching && (
                        <div className="position-absolute end-0 top-50 translate-middle-y me-2">
                          <div className="spinner-border spinner-border-sm text-primary"></div>
                        </div>
                      )}
                      {alumnoResults.length > 0 && (
                        <div className="list-group position-absolute w-100 shadow-sm" style={{ zIndex: 10, maxHeight: '200px', overflowY: 'auto' }}>
                          {alumnoResults.map(a => (
                            <button key={a.id} type="button"
                              className="list-group-item list-group-item-action py-2"
                              onClick={() => {
                                if (!isAlumnoAssignedToOtherComision(a)) handleAddAlumno(a.id);
                              }}
                              disabled={isAlumnoAssignedToOtherComision(a)}>
                              <strong>{a.name} {a.surname}</strong>
                              <small className="d-block text-muted">{a.email}</small>
                              <small className={`d-block ${getAlumnoComision(a) ? 'text-primary' : 'text-muted'}`}>
                                Comisión: {getAlumnoComision(a)?.nombre || 'Sin asignar'}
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
      )}
    </div>
  );
}

export default AdminDashboard;
