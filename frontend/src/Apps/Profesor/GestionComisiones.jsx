import React, { useState, useEffect } from 'react';
import { FaPlus, FaEdit, FaTrash, FaUsers, FaCopy, FaCheck, FaUserPlus, FaUserMinus } from 'react-icons/fa';
import { 
  getComisionesProfesor, 
  createComision, 
  updateComision, 
  deleteComision,
  agregarAlumno,
  removerAlumno,
  getComisionById
} from '../../services/comision.service';
import { getMaterias } from '../../services/materia.service';
import Navbar from '../../Components/Navbar/Navbar';
import Sidebar from '../../Components/Sidebar/SidebarProfesor';
import Spinner from '../../Components/Spinner/Spinner';
import Toast from '../../Components/Toast/Toast';
import '../../styles/custom-theme.css';

const GestionComisiones = () => {
  const [comisiones, setComisiones] = useState([]);
  const [materias, setMaterias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedComision, setSelectedComision] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showAlumnosModal, setShowAlumnosModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [formData, setFormData] = useState({
    nombre: '',
    codigo: '',
    descripcion: '',
    anio: new Date().getFullYear(),
    cuatrimestre: 1,
    materiaId: ''
  });
  const [emailAlumno, setEmailAlumno] = useState('');
  const [copiedCode, setCopiedCode] = useState(null);
  const [toast, setToast] = useState({ show: false, message: '', type: '' });
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [comisionesRes, materiasRes] = await Promise.all([
        getComisionesProfesor(),
        getMaterias()
      ]);
      setComisiones(comisionesRes.data);
      setMaterias(materiasRes);
    } catch (error) {
      console.error('Error cargando datos:', error);
      showToast('Error al cargar los datos', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message, type) => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: '' }), 3000);
  };

  const handleCopyCode = (codigo) => {
    navigator.clipboard.writeText(codigo);
    setCopiedCode(codigo);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleOpenModal = (comision = null) => {
    if (comision) {
      setIsEditing(true);
      setFormData({
        nombre: comision.nombre,
        codigo: comision.codigo,
        descripcion: comision.descripcion || '',
        anio: comision.anio,
        cuatrimestre: comision.cuatrimestre || 1,
        materiaId: comision.materia?.id || ''
      });
      setSelectedComision(comision);
    } else {
      setIsEditing(false);
      setFormData({
        nombre: '',
        codigo: generateCode(),
        descripcion: '',
        anio: new Date().getFullYear(),
        cuatrimestre: 1,
        materiaId: ''
      });
      setSelectedComision(null);
    }
    setShowModal(true);
  };

  const generateCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isEditing) {
        await updateComision(selectedComision.id, formData);
        showToast('Comision actualizada correctamente', 'success');
      } else {
        await createComision(formData);
        showToast('Comision creada correctamente', 'success');
      }
      setShowModal(false);
      loadData();
    } catch (error) {
      console.error('Error guardando comision:', error);
      showToast(error.response?.data?.error || 'Error al guardar la comision', 'danger');
    }
  };

  const handleDelete = async () => {
    try {
      await deleteComision(selectedComision.id);
      showToast('Comision eliminada correctamente', 'success');
      setShowDeleteModal(false);
      setSelectedComision(null);
      loadData();
    } catch (error) {
      console.error('Error eliminando comision:', error);
      showToast('Error al eliminar la comision', 'danger');
    }
  };

  const handleOpenAlumnos = async (comision) => {
    try {
      const comisionDetail = await getComisionById(comision.id);
      setSelectedComision(comisionDetail);
      setShowAlumnosModal(true);
    } catch (error) {
      console.error('Error cargando alumnos:', error);
      showToast('Error al cargar los alumnos', 'danger');
    }
  };

  const handleAgregarAlumno = async (e) => {
    e.preventDefault();
    try {
      await agregarAlumno(selectedComision.id, emailAlumno);
      showToast('Alumno agregado correctamente', 'success');
      setEmailAlumno('');
      const comisionDetail = await getComisionById(selectedComision.id);
      setSelectedComision(comisionDetail);
      loadData();
    } catch (error) {
      console.error('Error agregando alumno:', error);
      showToast(error.response?.data?.error || 'Error al agregar el alumno', 'danger');
    }
  };

  const handleRemoverAlumno = async (alumnoId) => {
    try {
      await removerAlumno(selectedComision.id, alumnoId);
      showToast('Alumno removido correctamente', 'success');
      const comisionDetail = await getComisionById(selectedComision.id);
      setSelectedComision(comisionDetail);
      loadData();
    } catch (error) {
      console.error('Error removiendo alumno:', error);
      showToast('Error al remover el alumno', 'danger');
    }
  };

  return (
    <div className="min-vh-100 bg-background">
      <Navbar userRole="PROFESOR" />
      
      <div className="container-fluid">
        <div className="row">
          <div className="col-md-3 col-lg-2 px-0">
            <Sidebar activeItem="comisiones" />
          </div>

          <main className="col-md-9 col-lg-10 px-4 py-4">
            {/* Header */}
            <div className="d-flex justify-content-between align-items-center mb-4">
              <div>
                <h1 className="h3 mb-1 fw-bold text-primary-edu">Mis Comisiones</h1>
                <p className="text-muted mb-0">Gestiona tus comisiones y alumnos inscriptos</p>
              </div>
              <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                <FaPlus className="me-2" /> Nueva Comision
              </button>
            </div>

            {loading ? (
              <div className="text-center py-5">
                <Spinner />
              </div>
            ) : comisiones.length === 0 ? (
              <div className="empty-state">
                <FaUsers className="empty-icon" />
                <h4>No tienes comisiones</h4>
                <p>Crea tu primera comision para comenzar a agregar alumnos</p>
                <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                  <FaPlus className="me-2" /> Nueva Comision
                </button>
              </div>
            ) : (
              <div className="row g-4">
                {comisiones.map(comision => (
                  <div key={comision.id} className="col-md-6 col-lg-4">
                    <div className="card-edu comision-card h-100">
                      <div className="card-body">
                        <div className="d-flex justify-content-between align-items-start mb-3">
                          <div>
                            <h5 className="card-title fw-semibold mb-1">{comision.nombre}</h5>
                            <p className="text-muted small mb-0">{comision.materia?.nombre}</p>
                          </div>
                          <span className={`badge ${comision.activa ? 'bg-success' : 'bg-secondary'}`}>
                            {comision.activa ? 'Activa' : 'Inactiva'}
                          </span>
                        </div>

                        {/* Codigo de comision */}
                        <div className="mb-3">
                          <label className="form-label small text-muted mb-1">Codigo de inscripcion</label>
                          <div className="d-flex align-items-center gap-2">
                            <span className="comision-code flex-grow-1">{comision.codigo}</span>
                            <button 
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => handleCopyCode(comision.codigo)}
                              title="Copiar codigo"
                            >
                              {copiedCode === comision.codigo ? <FaCheck /> : <FaCopy />}
                            </button>
                          </div>
                        </div>

                        {/* Info */}
                        <div className="row text-center mb-3">
                          <div className="col-6">
                            <p className="mb-0 fw-bold">{comision._count?.alumnos || 0}</p>
                            <small className="text-muted">Alumnos</small>
                          </div>
                          <div className="col-6">
                            <p className="mb-0 fw-bold">{comision._count?.materiales || 0}</p>
                            <small className="text-muted">Materiales</small>
                          </div>
                        </div>

                        <p className="text-muted small mb-3">
                          {comision.anio} - {comision.cuatrimestre ? `${comision.cuatrimestre}° Cuatrimestre` : 'Anual'}
                        </p>
                      </div>
                      <div className="card-footer bg-transparent border-0 pt-0">
                        <div className="d-flex gap-2">
                          <button 
                            className="btn btn-outline-primary btn-sm flex-grow-1"
                            onClick={() => handleOpenAlumnos(comision)}
                          >
                            <FaUsers className="me-1" /> Alumnos
                          </button>
                          <button 
                            className="btn btn-outline-secondary btn-sm"
                            onClick={() => handleOpenModal(comision)}
                          >
                            <FaEdit />
                          </button>
                          <button 
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => { setSelectedComision(comision); setShowDeleteModal(true); }}
                          >
                            <FaTrash />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Modal Crear/Editar Comision */}
      {showModal && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content modal-edu">
              <div className="modal-header">
                <h5 className="modal-title">{isEditing ? 'Editar Comision' : 'Nueva Comision'}</h5>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label form-label-edu">Nombre de la Comision</label>
                    <input
                      type="text"
                      className="form-control form-control-edu"
                      value={formData.nombre}
                      onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                      placeholder="Ej: Comision A - Turno Mañana"
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label form-label-edu">Codigo de Inscripcion</label>
                    <div className="input-group">
                      <input
                        type="text"
                        className="form-control form-control-edu"
                        value={formData.codigo}
                        onChange={(e) => setFormData({ ...formData, codigo: e.target.value.toUpperCase() })}
                        maxLength={10}
                        required
                      />
                      <button 
                        type="button" 
                        className="btn btn-outline-secondary"
                        onClick={() => setFormData({ ...formData, codigo: generateCode() })}
                      >
                        Generar
                      </button>
                    </div>
                    <small className="text-muted">Los alumnos usaran este codigo para inscribirse</small>
                  </div>

                  <div className="mb-3">
                    <label className="form-label form-label-edu">Materia</label>
                    <select
                      className="form-select form-control-edu"
                      value={formData.materiaId}
                      onChange={(e) => setFormData({ ...formData, materiaId: e.target.value })}
                      required
                    >
                      <option value="">Seleccionar materia...</option>
                      {materias.map(m => (
                        <option key={m.id} value={m.id}>{m.nombre}</option>
                      ))}
                    </select>
                  </div>

                  <div className="row">
                    <div className="col-6">
                      <div className="mb-3">
                        <label className="form-label form-label-edu">Año</label>
                        <input
                          type="number"
                          className="form-control form-control-edu"
                          value={formData.anio}
                          onChange={(e) => setFormData({ ...formData, anio: parseInt(e.target.value) })}
                          min={2020}
                          max={2030}
                          required
                        />
                      </div>
                    </div>
                    <div className="col-6">
                      <div className="mb-3">
                        <label className="form-label form-label-edu">Cuatrimestre</label>
                        <select
                          className="form-select form-control-edu"
                          value={formData.cuatrimestre || ''}
                          onChange={(e) => setFormData({ ...formData, cuatrimestre: e.target.value ? parseInt(e.target.value) : null })}
                        >
                          <option value="">Anual</option>
                          <option value="1">1° Cuatrimestre</option>
                          <option value="2">2° Cuatrimestre</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label form-label-edu">Descripcion (opcional)</label>
                    <textarea
                      className="form-control form-control-edu"
                      value={formData.descripcion}
                      onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                      rows={3}
                      placeholder="Informacion adicional sobre la comision..."
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowModal(false)}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {isEditing ? 'Guardar Cambios' : 'Crear Comision'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal Alumnos */}
      {showAlumnosModal && selectedComision && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content modal-edu">
              <div className="modal-header">
                <div>
                  <h5 className="modal-title mb-0">Alumnos - {selectedComision.nombre}</h5>
                  <small className="text-light opacity-75">{selectedComision.alumnos?.length || 0} inscriptos</small>
                </div>
                <button type="button" className="btn-close" onClick={() => setShowAlumnosModal(false)}></button>
              </div>
              <div className="modal-body">
                {/* Agregar alumno */}
                <form onSubmit={handleAgregarAlumno} className="mb-4">
                  <label className="form-label form-label-edu">Agregar Alumno por Email</label>
                  <div className="input-group">
                    <input
                      type="email"
                      className="form-control form-control-edu"
                      value={emailAlumno}
                      onChange={(e) => setEmailAlumno(e.target.value)}
                      placeholder="alumno@universidad.edu"
                      required
                    />
                    <button type="submit" className="btn btn-primary">
                      <FaUserPlus className="me-1" /> Agregar
                    </button>
                  </div>
                </form>

                {/* Lista de alumnos */}
                {selectedComision.alumnos?.length === 0 ? (
                  <div className="text-center py-4 text-muted">
                    <FaUsers size={40} className="mb-2 opacity-50" />
                    <p>No hay alumnos inscriptos en esta comision</p>
                  </div>
                ) : (
                  <div className="list-group">
                    {selectedComision.alumnos?.map(inscripcion => (
                      <div key={inscripcion.alumno.id} className="list-group-item d-flex justify-content-between align-items-center">
                        <div>
                          <p className="mb-0 fw-medium">{inscripcion.alumno.name} {inscripcion.alumno.surname}</p>
                          <small className="text-muted">{inscripcion.alumno.email}</small>
                        </div>
                        <button 
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => handleRemoverAlumno(inscripcion.alumno.id)}
                          title="Remover alumno"
                        >
                          <FaUserMinus />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setShowAlumnosModal(false)}>
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Eliminar */}
      {showDeleteModal && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header bg-danger text-white">
                <h5 className="modal-title">Eliminar Comision</h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setShowDeleteModal(false)}></button>
              </div>
              <div className="modal-body">
                <p>¿Estas seguro de que deseas eliminar la comision <strong>{selectedComision?.nombre}</strong>?</p>
                <p className="text-danger small mb-0">
                  Esta accion eliminara todos los alumnos inscriptos y no se puede deshacer.
                </p>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setShowDeleteModal(false)}>
                  Cancelar
                </button>
                <button type="button" className="btn btn-danger" onClick={handleDelete}>
                  Eliminar Comision
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast.show && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast({ show: false })} />
      )}
    </div>
  );
};

export default GestionComisiones;
