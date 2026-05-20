import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { materialService, comisionService } from '../../Services/api';
import { validateMaterialPdf } from '../../Validations/fileValidation';
import '../../styles/custom-theme.css';

const TIPOS_MATERIAL = [
  { value: 'PARCIAL', label: 'Parcial' },
  { value: 'PARCIAL_RESUELTO', label: 'Parcial Resuelto' },
  { value: 'FINAL', label: 'Final' },
  { value: 'FINAL_RESUELTO', label: 'Final Resuelto' },
  { value: 'PRACTICA', label: 'Práctica' },
  { value: 'PRACTICA_RESUELTA', label: 'Práctica Resuelta' },
  { value: 'APUNTE', label: 'Apunte' },
  { value: 'RESUMEN', label: 'Resumen' },
  { value: 'GUIA', label: 'Guía' },
  { value: 'VIDEO', label: 'Video' },
  { value: 'PRESENTACION', label: 'Presentación' },
  { value: 'OTRO', label: 'Otro' },
];

export const MaterialForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = !!id;

  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [comisionMaterias, setComisionMaterias] = useState([]);
  const [alert, setAlert] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [formData, setFormData] = useState({
    titulo: '', descripcion: '', tipo: 'APUNTE',
    comisionId: '', materiaId: '', comisionMateriaId: '',
    numeroParcial: '', añoCursada: new Date().getFullYear(),
    archivo: '',
    tipoRecurso: 'PDF'
  });

  const location = useLocation();

  useEffect(() => {
    loadInitialData();
  }, [id]);

  const loadInitialData = async () => {
    try {
      setLoadingData(true);
      const comisionesRes = await comisionService.getMyComisiones();
      const cmList = comisionesRes.data?.data || comisionesRes.data || [];
      setComisionMaterias(Array.isArray(cmList) ? cmList : []);

      if (!isEditing && location.state?.comisionMateriaId) {
        const cm = cmList.find((item) => String(item.id) === String(location.state.comisionMateriaId));
        if (cm) {
          setFormData((prev) => ({
            ...prev,
            comisionId: cm.comision?.id || '',
            materiaId: cm.materia?.id || '',
            comisionMateriaId: cm.id,
          }));
        }
      }

      if (isEditing) {
        const res = await materialService.getById(id);
        const material = res.data?.data || res.data;
        const cm = cmList.find((item) => item.id === material.comisionMateriaId);
        setFormData({
          titulo: material.titulo || '',
          descripcion: material.descripcion || '',
          tipo: material.tipo || 'APUNTE',
          comisionId: cm?.comision?.id || '',
          materiaId: cm?.materia?.id || '',
          comisionMateriaId: material.comisionMateriaId || '',
          numeroParcial: material.numeroParcial || '',
          añoCursada: material.añoCursada || new Date().getFullYear(),
          archivo: material.archivo || '',
          tipoRecurso: material.tipoRecurso || 'PDF'
        });
      }
    } catch (error) {
      console.error('Error cargando datos:', error);
      showAlert('Error al cargar los datos', 'danger');
    } finally {
      setLoadingData(false);
    }
  };

  const showAlert = (text, type = 'success') => {
    setAlert({ text, type });
    setTimeout(() => setAlert(null), 4000);
  };

  const isValidUrl = (value) => {
    try {
      const url = new URL(value);
      return ['http:', 'https:'].includes(url.protocol);
    } catch {
      return false;
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'comisionId') {
      setFormData((prev) => ({
        ...prev,
        comisionId: value,
        materiaId: '',
        comisionMateriaId: '',
      }));
      return;
    }

    if (name === 'materiaId') {
      const cm = comisionMaterias.find(
        (item) => String(item.comision?.id) === String(formData.comisionId) && String(item.materia?.id) === String(value)
      );
      setFormData((prev) => ({
        ...prev,
        materiaId: value,
        comisionMateriaId: cm?.id || '',
      }));
      return;
    }

    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleResourceTypeChange = (tipoRecurso) => {
    if (formData.tipoRecurso === tipoRecurso) return;

    setSelectedFile(null);
    setFormData((prev) => ({
      ...prev,
      tipoRecurso,
      archivo: prev.tipoRecurso === tipoRecurso ? prev.archivo : '',
    }));

    const fileInput = document.getElementById('archivo');
    if (fileInput) fileInput.value = '';
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const validation = validateMaterialPdf(file);
      if (!validation.valid) {
        showAlert(validation.message, 'warning');
        e.target.value = '';
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.titulo.trim()) { showAlert('El título es obligatorio', 'warning'); return; }
    if (!formData.tipo) { showAlert('Seleccioná un tipo de material', 'warning'); return; }
    if (!formData.comisionMateriaId) { showAlert('Seleccioná una materia/comisión', 'warning'); return; }
    if (formData.tipoRecurso === 'PDF') {
      if (!selectedFile && !formData.archivo) {
        showAlert('Debes subir un PDF', 'warning'); return;
      }

      if (selectedFile) {
        const validation = validateMaterialPdf(selectedFile);
        if (!validation.valid) {
          showAlert(validation.message, 'warning'); return;
        }
      }
    }

    if (formData.tipoRecurso === 'LINK' && !isValidUrl(formData.archivo.trim())) {
      showAlert('Ingresa una URL valida', 'warning'); return;
    }

    try {
      setLoading(true);
      let archivoUrl = formData.archivo;

      if (formData.tipoRecurso === 'PDF' && selectedFile) {
        setUploading(true);
        const uploadRes = await materialService.uploadFile(selectedFile);
        archivoUrl = uploadRes.data?.url || uploadRes.data;
        setUploading(false);
      } else if (formData.tipoRecurso === 'LINK') {
        archivoUrl = formData.archivo.trim();
      }

      const payload = {
        titulo: formData.titulo,
        descripcion: formData.descripcion,
        tipo: formData.tipo,
        tipoRecurso: formData.tipoRecurso,
        archivo: archivoUrl,
        comisionMateriaId: parseInt(formData.comisionMateriaId),
        numeroParcial: formData.numeroParcial ? parseInt(formData.numeroParcial) : undefined,
        añoCursada: formData.añoCursada ? parseInt(formData.añoCursada) : undefined
      };

      if (isEditing) {
        await materialService.update(id, payload);
        showAlert('Material actualizado correctamente');
      } else {
        await materialService.create(payload);
        showAlert('Material creado correctamente');
      }

      setTimeout(() => navigate('/profesor/materiales'), 1500);
    } catch (error) {
      console.error('Error guardando material:', error);
      showAlert(error.response?.data?.message || error.response?.data?.error || 'Error al guardar el material', 'danger');
    } finally {
      setLoading(false);
      setUploading(false);
    }
  };

  const showNumeroParcial = ['PARCIAL', 'PARCIAL_RESUELTO', 'FINAL', 'FINAL_RESUELTO'].includes(formData.tipo);

  if (loadingData) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="spinner-border text-success"><span className="visually-hidden">Cargando...</span></div>
      </div>
    );
  }

  return (
    <div className="container py-4">
      {/* Header */}
      <div className="d-flex align-items-center mb-4">
        <button className="btn btn-outline-primary me-3" onClick={() => navigate(-1)}>
          <i className="bi bi-arrow-left"></i>
        </button>
        <div>
          <h1 className="h3 mb-1 fw-bold text-primary-edu">
            <i className="bi bi-file-earmark-plus me-2"></i>
            {isEditing ? 'Editar Material' : 'Subir Nuevo Material'}
          </h1>
          <p className="text-muted mb-0">
            {isEditing ? 'Modificá la información del material' : 'Compartí contenido con tus alumnos'}
          </p>
        </div>
      </div>

      {alert && (
        <div className={`alert alert-${alert.type} alert-dismissible fade show`}>
          {alert.text}
          <button type="button" className="btn-close" onClick={() => setAlert(null)}></button>
        </div>
      )}

      <div className="row">
        <div className="col-lg-8">
          <form onSubmit={handleSubmit}>
            <div className="card-edu p-4 mb-4">
              <h5 className="fw-semibold mb-4">
                <i className="bi bi-info-circle me-2"></i>Información del Material
              </h5>

              {/* Titulo */}
              <div className="mb-3">
                <label className="form-label form-label-edu">Título *</label>
                <input type="text" name="titulo" className="form-control form-control-edu"
                       value={formData.titulo} onChange={handleChange}
                       placeholder="Ej: Parcial 1 - Matemáticas 2024" required />
              </div>

              {/* Descripcion */}
              <div className="mb-3">
                <label className="form-label form-label-edu">Descripción</label>
                <textarea name="descripcion" className="form-control form-control-edu"
                          value={formData.descripcion} onChange={handleChange}
                          rows={3} placeholder="Descripción opcional del material..." />
              </div>

              {/* Tipo y Numero */}
              <div className="row">
                <div className={showNumeroParcial ? 'col-md-6' : 'col-12'}>
                  <div className="mb-3">
                    <label className="form-label form-label-edu">Tipo de Material *</label>
                    <select name="tipo" className="form-select form-control-edu"
                            value={formData.tipo} onChange={handleChange} required>
                      {TIPOS_MATERIAL.map(t => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                {showNumeroParcial && (
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label form-label-edu">Número</label>
                      <input type="number" name="numeroParcial"
                             className="form-control form-control-edu"
                             value={formData.numeroParcial} onChange={handleChange}
                             min={1} max={10} placeholder="Ej: 1, 2, 3..." />
                    </div>
                  </div>
                )}
              </div>

              {/* Materia/Comisión (ComisionMateria selection) */}
<div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label form-label-edu">Comisión *</label>
                  <select name="comisionId" className="form-select form-control-edu"
                          value={formData.comisionId} onChange={handleChange} required>
                    <option value="">Seleccionar comisión...</option>
                    {Array.from(new Map(comisionMaterias.map((cm) => [cm.comision?.id, cm.comision])).values())
                      .filter(Boolean)
                      .map((comision) => (
                        <option key={comision.id} value={comision.id}>
                          {comision.nombre} ({comision.anio}° año{comision.turno ? ` - ${comision.turno}` : ''})
                        </option>
                      ))}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label form-label-edu">Materia *</label>
                  <select name="materiaId" className="form-select form-control-edu"
                          value={formData.materiaId} onChange={handleChange} required disabled={!formData.comisionId}>
                    <option value="">{formData.comisionId ? 'Seleccionar materia...' : 'Seleccioná comisión primero'}</option>
                    {comisionMaterias
                      .filter((cm) => String(cm.comision?.id) === String(formData.comisionId))
                      .map((cm) => (
                        <option key={cm.materia?.id} value={cm.materia?.id}>
                          {cm.materia?.nombre}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              <div className="mt-2 text-muted small">
                El material estará disponible para los alumnos de la comisión seleccionada.
              </div>

              {/* Año cursada */}
              <div className="mb-3">
                <label className="form-label form-label-edu">Año de Cursada</label>
                <input type="number" name="añoCursada" className="form-control form-control-edu"
                       value={formData.añoCursada} onChange={handleChange}
                       min={2010} max={2030} />
              </div>
            </div>

            {/* Recurso */}
            <div className="card-edu p-4 mb-4">
              <h5 className="fw-semibold mb-4">
                <i className="bi bi-file-earmark-arrow-up me-2"></i>Recurso
              </h5>

              <div className="btn-group w-100 mb-3" role="group" aria-label="Tipo de recurso">
                <button
                  type="button"
                  className={`btn ${formData.tipoRecurso === 'PDF' ? 'btn-primary' : 'btn-outline-primary'}`}
                  onClick={() => handleResourceTypeChange('PDF')}
                >
                  <i className="bi bi-file-earmark-pdf me-2"></i>PDF
                </button>
                <button
                  type="button"
                  className={`btn ${formData.tipoRecurso === 'LINK' ? 'btn-primary' : 'btn-outline-primary'}`}
                  onClick={() => handleResourceTypeChange('LINK')}
                >
                  <i className="bi bi-link-45deg me-2"></i>Link externo
                </button>
              </div>

              {formData.tipoRecurso === 'PDF' && formData.archivo && !selectedFile && (
                <div className="alert alert-info d-flex align-items-center mb-3">
                  <i className="bi bi-file-earmark me-2"></i>
                  <span>Archivo actual: <strong>{formData.archivo.split('/').pop()}</strong></span>
                </div>
              )}

              {formData.tipoRecurso === 'PDF' ? (
                <div className="border border-2 rounded p-4 text-center"
                     style={{ borderStyle: 'dashed', borderColor: 'var(--border-color)', cursor: 'pointer' }}
                     onClick={() => document.getElementById('archivo')?.click()}>
                  <input type="file" id="archivo" className="d-none"
                         onChange={handleFileChange}
                         accept="application/pdf,.pdf" />
                  <i className="bi bi-cloud-arrow-up" style={{ fontSize: '2.5rem', color: 'var(--primary-color)' }}></i>
                  <p className="mb-1 fw-medium mt-2">
                    {selectedFile ? (
                      <><i className="bi bi-check-circle text-success me-2"></i>{selectedFile.name}</>
                    ) : 'Hace clic para seleccionar un PDF'}
                  </p>
                  <small className="text-muted">Solo PDF (max 50 MB)</small>
                </div>
              ) : (
                <div className="mb-3">
                  <label className="form-label form-label-edu">URL externa *</label>
                  <input
                    type="url"
                    name="archivo"
                    className="form-control form-control-edu"
                    value={formData.archivo}
                    onChange={handleChange}
                    placeholder="https://www.youtube.com/watch?v=..."
                    required
                  />
                  <small className="text-muted">Puede ser YouTube, Google Drive u otro enlace accesible.</small>
                </div>
              )}
            </div>

            {/* Botones */}
            <div className="d-flex gap-3 mb-4">
              <button type="button" className="btn btn-outline-secondary"
                      onClick={() => navigate(-1)}>
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary flex-grow-1" disabled={loading}>
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2"></span>
                    {uploading ? 'Subiendo archivo...' : 'Guardando...'}
                  </>
                ) : (
                  <>
                    <i className="bi bi-check-lg me-2"></i>
                    {isEditing ? 'Guardar Cambios' : 'Subir Material'}
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Sidebar */}
        <div className="col-lg-4">
          <div className="card-edu p-4">
            <h6 className="fw-semibold mb-3">
              <i className="bi bi-lightbulb me-2"></i>Consejos
            </h6>
            <ul className="list-unstyled text-muted small mb-0">
              <li className="mb-2">
                <strong>Título claro:</strong> Usá un título descriptivo que incluya el tipo de material y fecha.
              </li>
              <li className="mb-2">
                <strong>Materia correcta:</strong> Asegurate de seleccionar la materia/comisión adecuada para que tus alumnos puedan acceder.
              </li>
              <li className="mb-2">
                <strong>Descripción útil:</strong> Agregá información adicional como temas cubiertos o instrucciones.
              </li>
              <li>
                <strong>Recursos aceptados:</strong> Subi un PDF o pega un enlace externo valido.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MaterialForm;
