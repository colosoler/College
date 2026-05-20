import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { materiaService } from '../../Services/api';
import { DeleteConfirm } from '../../Components/DeleteConfirm';
import { Alert } from '../../Components/Alert';
import '../../styles/admin-panel.css';

const initialMateria = { nombre: '', anio: 1, descripcion: '' };

const readList = (response) => {
  const data = response.data?.materias || response.data?.data || response.data || [];
  return Array.isArray(data) ? data : [];
};

export function AdminMaterias() {
  const location = useLocation();
  const navigate = useNavigate();
  const isListView = location.pathname.endsWith('/listado');
  const [materias, setMaterias] = useState([]);
  const [newMateria, setNewMateria] = useState(initialMateria);
  const [editingMateria, setEditingMateria] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteAlert, setDeleteAlert] = useState({ show: false, message: '', variant: 'success' });

  useEffect(() => {
    loadMaterias();
  }, []);

  const loadMaterias = async () => {
    setLoading(true);
    try {
      const res = await materiaService.getAll();
      setMaterias(readList(res));
    } catch {
      setError('Error al cargar materias');
    } finally {
      setLoading(false);
    }
  };

  const materiasByYear = useMemo(() => {
    return materias.reduce((acc, materia) => {
      const year = materia.anio || 1;
      if (!acc[year]) acc[year] = [];
      acc[year].push(materia);
      return acc;
    }, {});
  }, [materias]);

  const years = Object.keys(materiasByYear).sort((a, b) => Number(a) - Number(b));

  const handleCreateMateria = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      await materiaService.create({
        nombre: newMateria.nombre.trim(),
        anio: Number(newMateria.anio),
        descripcion: newMateria.descripcion.trim() || undefined,
      });
      setNewMateria(initialMateria);
      await loadMaterias();
      setSuccess('Materia creada correctamente');
      navigate('/admin/materias/listado');
    } catch (err) {
      setError(err.response?.data?.message || 'Error al crear materia');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateMateria = async (event) => {
    event.preventDefault();
    if (!editingMateria) return;
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      await materiaService.update(editingMateria.id, {
        nombre: editingMateria.nombre.trim(),
        anio: Number(editingMateria.anio),
        descripcion: editingMateria.descripcion?.trim() || undefined,
      });
      setEditingMateria(null);
      await loadMaterias();
      setSuccess('Materia actualizada correctamente');
    } catch (err) {
      setError(err.response?.data?.message || 'Error al actualizar materia');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMateria = async () => {
    if (!deleteTarget) return;
    setError('');
    setSuccess('');
    try {
      await materiaService.delete(deleteTarget.id);
      setDeleteTarget(null);
      await loadMaterias();
      setDeleteAlert({ show: true, message: 'Materia eliminada correctamente', variant: 'success' });
    } catch (err) {
      setDeleteAlert({ show: true, message: err.response?.data?.message || 'Error al eliminar materia', variant: 'danger' });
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
            <span className="option-badge badge-blue">Administración académica</span>
            <h1 className="admin-page-title">Nueva materia</h1>
            <p className="admin-page-subtitle">Registro curricular por año escolar.</p>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <Link to="/admin/dashboard" className="btn btn-outline-secondary">Panel</Link>
            <Link to="/admin/materias/listado" className="btn btn-primary">Ver materias</Link>
          </div>
        </div>

        {renderMessages()}

        <div className="admin-form-layout">
          <div className="card border-0 shadow-sm">
            <div className="admin-card-head">
              <div className="admin-name">Datos de la materia</div>
              <div className="admin-meta">La materia quedará disponible para asignarla a comisiones del mismo año.</div>
            </div>
            <div className="admin-card-body">
              <form onSubmit={handleCreateMateria}>
                <div className="mb-3">
                  <label className="form-label">Nombre</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newMateria.nombre}
                    onChange={(event) => setNewMateria({ ...newMateria, nombre: event.target.value })}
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
                    value={newMateria.anio}
                    onChange={(event) => setNewMateria({ ...newMateria, anio: event.target.value })}
                    required
                  />
                </div>
                <div className="mb-4">
                  <label className="form-label">Descripción <small className="text-muted">(opcional)</small></label>
                  <input
                    type="text"
                    className="form-control"
                    value={newMateria.descripcion}
                    onChange={(event) => setNewMateria({ ...newMateria, descripcion: event.target.value })}
                  />
                </div>
                <button type="submit" className="btn btn-primary w-100" disabled={saving}>
                  {saving ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-plus-circle me-2" />}
                  Crear materia
                </button>
              </form>
            </div>
          </div>

          <div className="admin-insight-panel">
            <div className="admin-kpi">
              <span>Materias registradas</span>
              <strong>{materias.length}</strong>
            </div>
            <div className="admin-kpi">
              <span>Años con materias</span>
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
          <span className="option-badge badge-blue">Plan academico</span>
          <h1 className="admin-page-title">Materias creadas</h1>
          <p className="admin-page-subtitle">Organización por año escolar.</p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <Link to="/admin/dashboard" className="btn btn-outline-secondary">Panel</Link>
          <Link to="/admin/materias" className="btn btn-primary">Nueva materia</Link>
        </div>
      </div>

      {renderMessages()}

      <div className="admin-panel-grid">
        <div className="admin-sidebar">
          <div className="admin-sidebar-title">Materias por año</div>
          {loading ? (
            <div className="admin-empty-state"><div className="spinner-border text-primary" /></div>
          ) : materias.length === 0 ? (
            <div className="admin-empty-state">No hay materias creadas.</div>
          ) : (
            years.map((year) => (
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
                    <span className="chip chip-gray">{materia.anio}°</span>
                  </button>
                ))}
              </div>
            ))
          )}
        </div>

        <div className="admin-main">
          {editingMateria ? (
            <div className="card border-0 shadow-sm">
              <div className="admin-card-head">
                <div className="admin-topbar mb-0">
                  <div>
                    <div className="admin-name">Editar materia</div>
                    <div className="admin-meta">{editingMateria.nombre}</div>
                  </div>
                  <button type="button" className="mini-btn" onClick={() => setEditingMateria(null)}>
                    Cerrar
                  </button>
                </div>
              </div>
              <div className="admin-card-body">
                <form onSubmit={handleUpdateMateria}>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Nombre</label>
                      <input
                        type="text"
                        className="form-control"
                        value={editingMateria.nombre}
                        onChange={(event) => setEditingMateria({ ...editingMateria, nombre: event.target.value })}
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
                        value={editingMateria.anio}
                        onChange={(event) => setEditingMateria({ ...editingMateria, anio: event.target.value })}
                        required
                      />
                    </div>
                    <div className="col-md-12">
                      <label className="form-label">Descripción</label>
                      <input
                        type="text"
                        className="form-control"
                        value={editingMateria.descripcion || ''}
                        onChange={(event) => setEditingMateria({ ...editingMateria, descripcion: event.target.value })}
                      />
                    </div>
                  </div>
                  <div className="d-flex gap-2 mt-4">
                    <button type="submit" className="btn btn-primary" disabled={saving}>
                      Guardar cambios
                    </button>
                    <button type="button" className="btn btn-outline-danger" onClick={() => setDeleteTarget(editingMateria)}>
                      Eliminar
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : (
            <div className="admin-empty-state">
              <i className="bi bi-journal-bookmark" />
              <h4 className="mt-3">Selecciona una materia</h4>
              <p className="text-muted mb-0">El detalle aparecerá en este panel.</p>
            </div>
          )}
        </div>
      </div>

      <DeleteConfirm
        show={!!deleteTarget}
        onHide={() => setDeleteTarget(null)}
        onConfirm={handleDeleteMateria}
        message="¿Estás seguro de eliminar esta materia?"
        materialTitle={deleteTarget?.nombre}
        confirmText="eliminación"
        buttonTitle="Eliminar"
      />
    </div>
  );
}

export default AdminMaterias;
