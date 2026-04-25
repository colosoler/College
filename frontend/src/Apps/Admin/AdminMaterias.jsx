import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { materiaService } from '../../Services/api';
import '../../styles/admin-panel.css';

export function AdminMaterias() {
  const [materias, setMaterias] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [newMateria, setNewMateria] = useState({ nombre: '', anio: 1, descripcion: '' });
  const [editingMateria, setEditingMateria] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadMaterias();
  }, []);

  const loadMaterias = async () => {
    setLoading(true);
    try {
      const res = await materiaService.getAll();
      const data = res.data?.materias || res.data?.data || res.data || [];
      setMaterias(Array.isArray(data) ? data : []);
    } catch {
      setError('Error al cargar materias');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateMateria = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await materiaService.create({
        nombre: newMateria.nombre,
        anio: Number(newMateria.anio),
        descripcion: newMateria.descripcion || undefined
      });
      setSuccess('Materia creada correctamente');
      setNewMateria({ nombre: '', anio: 1, descripcion: '' });
      loadMaterias();
      navigate('/admin/materias');
    } catch (err) {
      setError(err.response?.data?.message || 'Error al crear materia');
    }
  };

  const handleUpdateMateria = async (e) => {
    e.preventDefault();
    if (!editingMateria) return;
    setError('');
    setSuccess('');
    try {
      await materiaService.update(editingMateria.id, {
        nombre: editingMateria.nombre,
        anio: Number(editingMateria.anio),
        descripcion: editingMateria.descripcion || undefined
      });
      setSuccess('Materia actualizada correctamente');
      setEditingMateria(null);
      loadMaterias();
      navigate('/admin/materias');
    } catch (err) {
      setError(err.response?.data?.message || 'Error al actualizar materia');
    }
  };

  const handleDeleteMateria = async (id) => {
    if (!confirm('¿Eliminar esta materia?')) return;
    setError('');
    setSuccess('');
    try {
      await materiaService.delete(id);
      setSuccess('Materia eliminada correctamente');
      loadMaterias();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al eliminar materia');
    }
  };

  const materiasByYear = materias.reduce((acc, materia) => {
    const year = materia.anio || 1;
    if (!acc[year]) acc[year] = [];
    acc[year].push(materia);
    return acc;
  }, {});

  return (
    <div className="container py-4">
      <div className="option-wrapper mb-4">
        <div className="option-header">
          <div>
            <span className="option-badge badge-blue">Administración</span>
            <div className="option-title">Materias</div>
          </div>
          <div className="option-desc">Crea, edita y organiza todas las materias desde un solo panel.</div>
        </div>
      </div>

      <div className="d-flex align-items-center justify-content-between mb-4">
        <div>
          <small className="text-muted">Selecciona una materia para editarla o completa el formulario para crear una nueva.</small>
        </div>
        <div className="d-flex gap-2">
          <Link to="/admin/dashboard" className="btn btn-outline-secondary">Panel</Link>
          <Link to="/admin/comisiones" className="btn btn-outline-secondary">Comisiones</Link>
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
          <div className="admin-sidebar-title">Materias por año</div>
          {loading ? (
            <div className="admin-empty-state">
              <div className="spinner-border text-primary" role="status" />
            </div>
          ) : materias.length === 0 ? (
            <div className="admin-empty-state">No hay materias creadas aún.</div>
          ) : (
            Object.keys(materiasByYear)
              .sort((a, b) => a - b)
              .map((year) => (
                <div key={year} className="admin-year">
                  <div className="admin-year-label">
                    <i className="bi bi-mortarboard" /> {year}° Año
                    <span className="badge bg-secondary ms-2">{materiasByYear[year].length}</span>
                  </div>
                  {materiasByYear[year].map((materia) => (
                    <button
                      key={materia.id}
                      type="button"
                      className={`admin-item ${editingMateria?.id === materia.id ? 'active' : ''}`}
                      onClick={() => setEditingMateria({ ...materia })}
                    >
                      <span>{materia.nombre}</span>
                      <div className="admin-dots">
                        <span className="dot dot-blue">{materia.anio}</span>
                      </div>
                    </button>
                  ))}
                </div>
              ))
          )}
        </div>

        <div className="admin-main">
          <div className="card border-0 shadow-sm">
            <div className="admin-card-head">
              <div className="admin-topbar">
                <div>
                  <div className="admin-name">{editingMateria ? 'Editar materia' : 'Nueva materia'}</div>
                  <div className="admin-meta">
                    {editingMateria
                      ? 'Modifica los datos de la materia seleccionada y guarda los cambios.'
                      : 'Crea una nueva materia para que esté disponible en comisiones y contenidos.'}
                  </div>
                </div>
                {editingMateria && (
                  <button type="button" className="mini-btn" onClick={() => setEditingMateria(null)}>
                    Nueva materia
                  </button>
                )}
              </div>
            </div>
            <div className="admin-card-body">
              <form onSubmit={editingMateria ? handleUpdateMateria : handleCreateMateria}>
                <div className="mb-3">
                  <label className="form-label">Nombre</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editingMateria ? editingMateria.nombre : newMateria.nombre}
                    onChange={(e) => editingMateria
                      ? setEditingMateria({ ...editingMateria, nombre: e.target.value })
                      : setNewMateria({ ...newMateria, nombre: e.target.value })}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Año</label>
                  <input
                    type="number"
                    className="form-control"
                    min={1}
                    max={7}
                    value={editingMateria ? editingMateria.anio : newMateria.anio}
                    onChange={(e) => editingMateria
                      ? setEditingMateria({ ...editingMateria, anio: e.target.value })
                      : setNewMateria({ ...newMateria, anio: e.target.value })}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">
                    Descripción <small className="text-muted">(opcional)</small>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    value={editingMateria ? (editingMateria.descripcion || '') : newMateria.descripcion}
                    onChange={(e) => editingMateria
                      ? setEditingMateria({ ...editingMateria, descripcion: e.target.value })
                      : setNewMateria({ ...newMateria, descripcion: e.target.value })}
                  />
                </div>

                <div className="d-flex gap-2">
                  <button type="submit" className="btn btn-primary flex-grow-1">
                    <i className={`bi ${editingMateria ? 'bi-check-lg' : 'bi-plus-circle'} me-2`} />
                    {editingMateria ? 'Guardar cambios' : 'Crear materia'}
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
      </div>
    </div>
  );
}

export default AdminMaterias;
