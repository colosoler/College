import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FaUpload, FaSave, FaArrowLeft, FaFile } from 'react-icons/fa';
import { createMaterial, updateMaterial, getMaterialById } from '../../services/material.service';
import { getComisionesProfesor } from '../../services/comision.service';
import { getMaterias } from '../../services/materia.service';
import { getCarreras } from '../../services/carrera.service';
import Navbar from '../../Components/Navbar/Navbar';
import Sidebar from '../../Components/Sidebar/SidebarProfesor';
import Spinner from '../../Components/Spinner/Spinner';
import Toast from '../../Components/Toast/Toast';
import '../../styles/custom-theme.css';

const TIPOS_MATERIAL = [
  { value: 'PARCIAL', label: 'Parcial' },
  { value: 'PARCIAL_RESUELTO', label: 'Parcial Resuelto' },
  { value: 'FINAL', label: 'Final' },
  { value: 'FINAL_RESUELTO', label: 'Final Resuelto' },
  { value: 'PRACTICA', label: 'Practica' },
  { value: 'PRACTICA_RESUELTA', label: 'Practica Resuelta' },
  { value: 'APUNTE', label: 'Apunte' },
  { value: 'RESUMEN', label: 'Resumen' },
  { value: 'GUIA', label: 'Guia' },
  { value: 'VIDEO', label: 'Video' },
  { value: 'PRESENTACION', label: 'Presentacion' },
  { value: 'OTRO', label: 'Otro' },
];

const MaterialForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = !!id;

  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [comisiones, setComisiones] = useState([]);
  const [materias, setMaterias] = useState([]);
  const [carreras, setCarreras] = useState([]);
  const [toast, setToast] = useState({ show: false, message: '', type: '' });
  const [selectedFile, setSelectedFile] = useState(null);
  
  const [formData, setFormData] = useState({
    titulo: '',
    descripcion: '',
    tipo: 'APUNTE',
    comisionId: '',
    materiaId: '',
    carreraId: '',
    numeroParcial: '',
    añoCursada: new Date().getFullYear(),
    archivo: ''
  });

  useEffect(() => {
    loadInitialData();
  }, [id]);

  const loadInitialData = async () => {
    try {
      setLoadingData(true);
      const [comisionesRes, materiasRes, carrerasRes] = await Promise.all([
        getComisionesProfesor(),
        getMaterias(),
        getCarreras()
      ]);

      setComisiones(comisionesRes.data);
      setMaterias(materiasRes);
      setCarreras(carrerasRes);

      if (isEditing) {
        const material = await getMaterialById(id);
        setFormData({
          titulo: material.titulo || '',
          descripcion: material.descripcion || '',
          tipo: material.tipo || 'APUNTE',
          comisionId: material.comisionId || '',
          materiaId: material.materiaId || '',
          carreraId: material.carreraId || '',
          numeroParcial: material.numeroParcial || '',
          añoCursada: material.añoCursada || new Date().getFullYear(),
          archivo: material.archivo || ''
        });
      }
    } catch (error) {
      console.error('Error cargando datos:', error);
      showToast('Error al cargar los datos', 'danger');
    } finally {
      setLoadingData(false);
    }
  };

  const showToast = (message, type) => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: '' }), 3000);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // Auto-completar materia y carrera cuando se selecciona comision
    if (name === 'comisionId' && value) {
      const comision = comisiones.find(c => c.id === parseInt(value));
      if (comision) {
        setFormData(prev => ({
          ...prev,
          comisionId: value,
          materiaId: comision.materia?.id || ''
        }));
      }
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      // En produccion, aqui subirias el archivo a un servicio como AWS S3
      // Por ahora solo guardamos el nombre
      setFormData(prev => ({ ...prev, archivo: file.name }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validaciones
    if (!formData.titulo.trim()) {
      showToast('El titulo es obligatorio', 'warning');
      return;
    }
    if (!formData.tipo) {
      showToast('Selecciona un tipo de material', 'warning');
      return;
    }
    if (!formData.comisionId) {
      showToast('Selecciona una comision', 'warning');
      return;
    }
    if (!isEditing && !selectedFile && !formData.archivo) {
      showToast('Debes subir un archivo', 'warning');
      return;
    }

    try {
      setLoading(true);
      
      const dataToSend = {
        ...formData,
        comisionId: parseInt(formData.comisionId),
        materiaId: parseInt(formData.materiaId),
        carreraId: parseInt(formData.carreraId) || null,
        numeroParcial: formData.numeroParcial ? parseInt(formData.numeroParcial) : null,
        añoCursada: formData.añoCursada ? parseInt(formData.añoCursada) : null
      };

      if (isEditing) {
        await updateMaterial(id, dataToSend);
        showToast('Material actualizado correctamente', 'success');
      } else {
        await createMaterial(dataToSend);
        showToast('Material creado correctamente', 'success');
      }

      setTimeout(() => navigate('/profesor'), 1500);
    } catch (error) {
      console.error('Error guardando material:', error);
      showToast(error.response?.data?.error || 'Error al guardar el material', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const showNumeroParcial = ['PARCIAL', 'PARCIAL_RESUELTO', 'FINAL', 'FINAL_RESUELTO'].includes(formData.tipo);

  if (loadingData) {
    return (
      <div className="min-vh-100 bg-background d-flex align-items-center justify-content-center">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="min-vh-100 bg-background">
      <Navbar userRole="PROFESOR" />
      
      <div className="container-fluid">
        <div className="row">
          <div className="col-md-3 col-lg-2 px-0">
            <Sidebar activeItem="materiales" />
          </div>

          <main className="col-md-9 col-lg-10 px-4 py-4">
            {/* Header */}
            <div className="d-flex align-items-center mb-4">
              <button className="btn btn-outline-primary me-3" onClick={() => navigate('/profesor')}>
                <FaArrowLeft />
              </button>
              <div>
                <h1 className="h3 mb-1 fw-bold text-primary-edu">
                  {isEditing ? 'Editar Material' : 'Subir Nuevo Material'}
                </h1>
                <p className="text-muted mb-0">
                  {isEditing ? 'Modifica la informacion del material' : 'Comparte contenido con tus alumnos'}
                </p>
              </div>
            </div>

            <div className="row">
              <div className="col-lg-8">
                <form onSubmit={handleSubmit}>
                  <div className="card-edu p-4 mb-4">
                    <h5 className="fw-semibold mb-4">Informacion del Material</h5>

                    {/* Titulo */}
                    <div className="mb-3">
                      <label className="form-label form-label-edu">Titulo *</label>
                      <input
                        type="text"
                        name="titulo"
                        className="form-control form-control-edu"
                        value={formData.titulo}
                        onChange={handleChange}
                        placeholder="Ej: Parcial 1 - Algebra Lineal 2024"
                        required
                      />
                    </div>

                    {/* Descripcion */}
                    <div className="mb-3">
                      <label className="form-label form-label-edu">Descripcion</label>
                      <textarea
                        name="descripcion"
                        className="form-control form-control-edu"
                        value={formData.descripcion}
                        onChange={handleChange}
                        rows={3}
                        placeholder="Descripcion opcional del material..."
                      />
                    </div>

                    {/* Tipo y Numero */}
                    <div className="row">
                      <div className="col-md-6">
                        <div className="mb-3">
                          <label className="form-label form-label-edu">Tipo de Material *</label>
                          <select
                            name="tipo"
                            className="form-select form-control-edu"
                            value={formData.tipo}
                            onChange={handleChange}
                            required
                          >
                            {TIPOS_MATERIAL.map(tipo => (
                              <option key={tipo.value} value={tipo.value}>{tipo.label}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      {showNumeroParcial && (
                        <div className="col-md-6">
                          <div className="mb-3">
                            <label className="form-label form-label-edu">Numero</label>
                            <input
                              type="number"
                              name="numeroParcial"
                              className="form-control form-control-edu"
                              value={formData.numeroParcial}
                              onChange={handleChange}
                              min={1}
                              max={10}
                              placeholder="Ej: 1, 2, 3..."
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Comision */}
                    <div className="mb-3">
                      <label className="form-label form-label-edu">Comision *</label>
                      <select
                        name="comisionId"
                        className="form-select form-control-edu"
                        value={formData.comisionId}
                        onChange={handleChange}
                        required
                      >
                        <option value="">Seleccionar comision...</option>
                        {comisiones.map(c => (
                          <option key={c.id} value={c.id}>
                            {c.nombre} - {c.materia?.nombre} ({c.codigo})
                          </option>
                        ))}
                      </select>
                      <small className="text-muted">El material estara disponible para los alumnos de esta comision</small>
                    </div>

                    {/* Materia y Carrera */}
                    <div className="row">
                      <div className="col-md-6">
                        <div className="mb-3">
                          <label className="form-label form-label-edu">Materia</label>
                          <select
                            name="materiaId"
                            className="form-select form-control-edu"
                            value={formData.materiaId}
                            onChange={handleChange}
                          >
                            <option value="">Seleccionar materia...</option>
                            {materias.map(m => (
                              <option key={m.id} value={m.id}>{m.nombre}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="col-md-6">
                        <div className="mb-3">
                          <label className="form-label form-label-edu">Carrera</label>
                          <select
                            name="carreraId"
                            className="form-select form-control-edu"
                            value={formData.carreraId}
                            onChange={handleChange}
                          >
                            <option value="">Seleccionar carrera...</option>
                            {carreras.map(c => (
                              <option key={c.id} value={c.id}>{c.nombre}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Año cursada */}
                    <div className="mb-3">
                      <label className="form-label form-label-edu">Año de Cursada</label>
                      <input
                        type="number"
                        name="añoCursada"
                        className="form-control form-control-edu"
                        value={formData.añoCursada}
                        onChange={handleChange}
                        min={2010}
                        max={2030}
                      />
                    </div>
                  </div>

                  {/* Archivo */}
                  <div className="card-edu p-4 mb-4">
                    <h5 className="fw-semibold mb-4">Archivo</h5>
                    
                    {formData.archivo && !selectedFile && (
                      <div className="alert alert-info d-flex align-items-center mb-3">
                        <FaFile className="me-2" />
                        <span>Archivo actual: <strong>{formData.archivo}</strong></span>
                      </div>
                    )}

                    <div className="border border-2 border-dashed rounded p-4 text-center">
                      <input
                        type="file"
                        id="archivo"
                        className="d-none"
                        onChange={handleFileChange}
                        accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.zip,.rar"
                      />
                      <label htmlFor="archivo" className="cursor-pointer w-100">
                        <FaUpload size={40} className="text-muted mb-3" />
                        <p className="mb-1 fw-medium">
                          {selectedFile ? selectedFile.name : 'Haz clic para seleccionar un archivo'}
                        </p>
                        <small className="text-muted">
                          PDF, Word, PowerPoint, Excel, TXT, ZIP (max 50MB)
                        </small>
                      </label>
                    </div>
                  </div>

                  {/* Botones */}
                  <div className="d-flex gap-3">
                    <button 
                      type="button" 
                      className="btn btn-outline-secondary"
                      onClick={() => navigate('/profesor')}
                    >
                      Cancelar
                    </button>
                    <button 
                      type="submit" 
                      className="btn btn-primary flex-grow-1"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2"></span>
                          Guardando...
                        </>
                      ) : (
                        <>
                          <FaSave className="me-2" />
                          {isEditing ? 'Guardar Cambios' : 'Subir Material'}
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>

              {/* Sidebar Info */}
              <div className="col-lg-4">
                <div className="card-edu p-4">
                  <h6 className="fw-semibold mb-3">Consejos</h6>
                  <ul className="list-unstyled text-muted small mb-0">
                    <li className="mb-2">
                      <strong>Titulo claro:</strong> Usa un titulo descriptivo que incluya el tipo de material y fecha.
                    </li>
                    <li className="mb-2">
                      <strong>Comision correcta:</strong> Asegurate de seleccionar la comision adecuada para que tus alumnos puedan acceder.
                    </li>
                    <li className="mb-2">
                      <strong>Descripcion util:</strong> Agrega informacion adicional como temas cubiertos o instrucciones.
                    </li>
                    <li>
                      <strong>Formatos aceptados:</strong> PDF es el formato recomendado para mejor compatibilidad.
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* Toast */}
      {toast.show && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast({ show: false })} />
      )}
    </div>
  );
};

export default MaterialForm;
