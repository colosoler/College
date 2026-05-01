import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { actividadService, comisionService } from '../../Services/api';
import '../../styles/custom-theme.css';

const formatDateTimeLocal = (date) => {
  const value = new Date(date);
  value.setMinutes(value.getMinutes() - value.getTimezoneOffset());
  return value.toISOString().slice(0, 16);
};

const createQuestion = () => ({
  enunciado: '',
  tipo: 'ABIERTA',
  respuestaCorrecta: '',
  opciones: ['', ''],
});

export const ActividadForm = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id: comisionIdParam, materiaId: materiaIdParam } = useParams();
  const preselectedComisionMateriaId = location.state?.comisionMateriaId;
  const [loadingData, setLoadingData] = useState(true);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);
  const [comisionMaterias, setComisionMaterias] = useState([]);
  const [formData, setFormData] = useState({
    titulo: '',
    descripcion: '',
    fechaLimite: formatDateTimeLocal(Date.now() + 24 * 60 * 60 * 1000),
    comisionId: '',
    materiaId: '',
    comisionMateriaId: '',
    preguntas: [createQuestion()],
  });

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setLoadingData(true);
        const res = await comisionService.getMyComisiones();
        const cmList = res.data?.data || res.data || [];
        const list = Array.isArray(cmList) ? cmList : [];
        setComisionMaterias(list);

        const selectedCm = list.find((cm) => {
          if (preselectedComisionMateriaId) {
            return String(cm.id) === String(preselectedComisionMateriaId);
          }
          return String(cm.comision?.id) === String(comisionIdParam) && String(cm.materia?.id) === String(materiaIdParam);
        });

        if (selectedCm) {
          setFormData((prev) => ({
            ...prev,
            comisionId: selectedCm.comision?.id || '',
            materiaId: selectedCm.materia?.id || '',
            comisionMateriaId: selectedCm.id || '',
          }));
        }
      } catch (error) {
        console.error('Error cargando datos:', error);
        setAlert({ text: 'No se pudieron cargar tus comisiones', type: 'danger' });
        setTimeout(() => setAlert(null), 4000);
      } finally {
        setLoadingData(false);
      }
    };

    loadInitialData();
  }, [comisionIdParam, materiaIdParam, preselectedComisionMateriaId]);

  const comisiones = useMemo(() => (
    Array.from(new Map(comisionMaterias.map((cm) => [cm.comision?.id, cm.comision])).values()).filter(Boolean)
  ), [comisionMaterias]);

  const materiasDisponibles = useMemo(() => (
    comisionMaterias.filter((cm) => String(cm.comision?.id) === String(formData.comisionId))
  ), [comisionMaterias, formData.comisionId]);

  const showAlert = (text, type = 'success') => {
    setAlert({ text, type });
    setTimeout(() => setAlert(null), 4000);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    if (name === 'comisionId') {
      setFormData((prev) => ({ ...prev, comisionId: value, materiaId: '', comisionMateriaId: '' }));
      return;
    }

    if (name === 'materiaId') {
      const cm = comisionMaterias.find(
        (item) => String(item.comision?.id) === String(formData.comisionId) && String(item.materia?.id) === String(value)
      );
      setFormData((prev) => ({ ...prev, materiaId: value, comisionMateriaId: cm?.id || '' }));
      return;
    }

    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const updateQuestion = (index, field, value) => {
    setFormData((prev) => ({
      ...prev,
      preguntas: prev.preguntas.map((pregunta, preguntaIndex) => {
        if (preguntaIndex !== index) return pregunta;
        if (field === 'tipo') {
          return {
            ...pregunta,
            tipo: value,
            respuestaCorrecta: '',
            opciones: value === 'MULTIPLE_CHOICE' ? (pregunta.opciones?.length >= 2 ? pregunta.opciones : ['', '']) : pregunta.opciones,
          };
        }
        return { ...pregunta, [field]: value };
      }),
    }));
  };

  const updateOption = (questionIndex, optionIndex, value) => {
    setFormData((prev) => ({
      ...prev,
      preguntas: prev.preguntas.map((pregunta, index) => {
        if (index !== questionIndex) return pregunta;
        const opciones = pregunta.opciones.map((opcion, currentIndex) => (
          currentIndex === optionIndex ? value : opcion
        ));
        const respuestaCorrecta = opciones.includes(pregunta.respuestaCorrecta) ? pregunta.respuestaCorrecta : '';
        return { ...pregunta, opciones, respuestaCorrecta };
      }),
    }));
  };

  const addOption = (questionIndex) => {
    setFormData((prev) => ({
      ...prev,
      preguntas: prev.preguntas.map((pregunta, index) => (
        index === questionIndex ? { ...pregunta, opciones: [...pregunta.opciones, ''] } : pregunta
      )),
    }));
  };

  const removeOption = (questionIndex, optionIndex) => {
    setFormData((prev) => ({
      ...prev,
      preguntas: prev.preguntas.map((pregunta, index) => {
        if (index !== questionIndex || pregunta.opciones.length <= 2) return pregunta;
        const opciones = pregunta.opciones.filter((_, currentIndex) => currentIndex !== optionIndex);
        const respuestaCorrecta = opciones.includes(pregunta.respuestaCorrecta) ? pregunta.respuestaCorrecta : '';
        return { ...pregunta, opciones, respuestaCorrecta };
      }),
    }));
  };

  const addQuestion = () => {
    setFormData((prev) => ({ ...prev, preguntas: [...prev.preguntas, createQuestion()] }));
  };

  const removeQuestion = (index) => {
    setFormData((prev) => ({
      ...prev,
      preguntas: prev.preguntas.length === 1
        ? prev.preguntas
        : prev.preguntas.filter((_, preguntaIndex) => preguntaIndex !== index),
    }));
  };

  const buildPayload = () => ({
    titulo: formData.titulo.trim(),
    descripcion: formData.descripcion.trim() || null,
    fechaLimite: new Date(formData.fechaLimite).toISOString(),
    comisionMateriaId: Number(formData.comisionMateriaId),
    preguntas: formData.preguntas.map((pregunta) => {
      const base = {
        enunciado: pregunta.enunciado.trim(),
        tipo: pregunta.tipo,
        respuestaCorrecta: pregunta.respuestaCorrecta.trim(),
      };

      if (pregunta.tipo === 'MULTIPLE_CHOICE') {
        base.opciones = pregunta.opciones.map((opcion) => opcion.trim()).filter(Boolean);
      }

      return base;
    }),
  });

  const validateForm = () => {
    if (!formData.titulo.trim()) return 'El titulo es obligatorio';
    if (!formData.comisionMateriaId) return 'Selecciona una comision y una materia';
    if (!formData.fechaLimite || new Date(formData.fechaLimite) <= new Date()) return 'La fecha limite debe ser futura';

    for (const [index, pregunta] of formData.preguntas.entries()) {
      if (!pregunta.enunciado.trim()) return `Completa el enunciado de la pregunta ${index + 1}`;
      if (!pregunta.respuestaCorrecta.trim()) return `Completa la respuesta correcta de la pregunta ${index + 1}`;

      if (pregunta.tipo === 'MULTIPLE_CHOICE') {
        const opciones = pregunta.opciones.map((opcion) => opcion.trim()).filter(Boolean);
        if (opciones.length < 2) return `La pregunta ${index + 1} necesita al menos dos opciones`;
        if (!opciones.includes(pregunta.respuestaCorrecta.trim())) {
          return `La respuesta correcta de la pregunta ${index + 1} debe ser una opcion`;
        }
      }
    }

    return null;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      showAlert(validationError, 'warning');
      return;
    }

    try {
      setLoading(true);
      await actividadService.create(buildPayload());
      showAlert('Actividad creada correctamente');
      setTimeout(() => navigate(`/profesor/comision/${formData.comisionId}/materia/${formData.materiaId}`), 900);
    } catch (error) {
      console.error('Error creando actividad:', error);
      showAlert(error.response?.data?.message || error.response?.data?.error || 'No se pudo crear la actividad', 'danger');
    } finally {
      setLoading(false);
    }
  };

  if (loadingData) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="spinner-border text-success"><span className="visually-hidden">Cargando...</span></div>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <div className="d-flex align-items-center mb-4">
        <button className="btn btn-outline-primary me-3" onClick={() => navigate(-1)}>
          <i className="bi bi-arrow-left"></i>
        </button>
        <div>
          <h1 className="h3 mb-1 fw-bold text-primary-edu">
            <i className="bi bi-clipboard-plus me-2"></i>Nueva actividad
          </h1>
          <p className="text-muted mb-0">Crea una actividad autocorregible para una comision y materia.</p>
        </div>
      </div>

      {alert && (
        <div className={`alert alert-${alert.type} alert-dismissible fade show`}>
          {alert.text}
          <button type="button" className="btn-close" onClick={() => setAlert(null)}></button>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="row">
          <div className="col-lg-8">
            <div className="card-edu p-4 mb-4">
              <h5 className="fw-semibold mb-4">
                <i className="bi bi-info-circle me-2"></i>Datos de la actividad
              </h5>

              <div className="mb-3">
                <label className="form-label form-label-edu">Titulo *</label>
                <input
                  type="text"
                  name="titulo"
                  className="form-control form-control-edu"
                  value={formData.titulo}
                  onChange={handleChange}
                  placeholder="Ej: Comprension lectora - Unidad 2"
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label form-label-edu">Descripcion</label>
                <textarea
                  name="descripcion"
                  className="form-control form-control-edu"
                  value={formData.descripcion}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Indicaciones o temas incluidos..."
                />
              </div>

              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label form-label-edu">Comision *</label>
                  <select
                    name="comisionId"
                    className="form-select form-control-edu"
                    value={formData.comisionId}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Seleccionar comision...</option>
                    {comisiones.map((comision) => (
                      <option key={comision.id} value={comision.id}>
                        {comision.nombre} ({comision.anio}° año{comision.turno ? ` - ${comision.turno}` : ''})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label form-label-edu">Materia *</label>
                  <select
                    name="materiaId"
                    className="form-select form-control-edu"
                    value={formData.materiaId}
                    onChange={handleChange}
                    disabled={!formData.comisionId}
                    required
                  >
                    <option value="">{formData.comisionId ? 'Seleccionar materia...' : 'Selecciona comision primero'}</option>
                    {materiasDisponibles.map((cm) => (
                      <option key={cm.id} value={cm.materia?.id}>{cm.materia?.nombre}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-3">
                <label className="form-label form-label-edu">Fecha limite *</label>
                <input
                  type="datetime-local"
                  name="fechaLimite"
                  className="form-control form-control-edu"
                  value={formData.fechaLimite}
                  min={formatDateTimeLocal(Date.now())}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="card-edu p-4 mb-4">
              <div className="d-flex justify-content-between align-items-center mb-4">
                <h5 className="fw-semibold mb-0">
                  <i className="bi bi-list-check me-2"></i>Preguntas
                </h5>
                <button type="button" className="btn btn-outline-primary btn-sm" onClick={addQuestion}>
                  <i className="bi bi-plus-lg me-1"></i>Agregar pregunta
                </button>
              </div>

              {formData.preguntas.map((pregunta, questionIndex) => (
                <div key={`pregunta-${questionIndex}`} className="border rounded p-3 mb-3">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <strong>Pregunta {questionIndex + 1}</strong>
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm"
                      onClick={() => removeQuestion(questionIndex)}
                      disabled={formData.preguntas.length === 1}
                      title="Quitar pregunta"
                    >
                      <i className="bi bi-trash"></i>
                    </button>
                  </div>

                  <div className="mb-3">
                    <label className="form-label form-label-edu">Enunciado *</label>
                    <textarea
                      className="form-control form-control-edu"
                      rows={2}
                      value={pregunta.enunciado}
                      onChange={(event) => updateQuestion(questionIndex, 'enunciado', event.target.value)}
                      placeholder="Escribe la consigna de la pregunta..."
                    />
                  </div>

                  <div className="row g-3">
                    <div className="col-md-5">
                      <label className="form-label form-label-edu">Tipo de respuesta</label>
                      <select
                        className="form-select form-control-edu"
                        value={pregunta.tipo}
                        onChange={(event) => updateQuestion(questionIndex, 'tipo', event.target.value)}
                      >
                        <option value="ABIERTA">Respuesta escrita</option>
                        <option value="MULTIPLE_CHOICE">Multiple choice</option>
                      </select>
                    </div>
                    <div className="col-md-7">
                      <label className="form-label form-label-edu">Respuesta correcta *</label>
                      {pregunta.tipo === 'MULTIPLE_CHOICE' ? (
                        <select
                          className="form-select form-control-edu"
                          value={pregunta.respuestaCorrecta}
                          onChange={(event) => updateQuestion(questionIndex, 'respuestaCorrecta', event.target.value)}
                        >
                          <option value="">Seleccionar opcion correcta...</option>
                          {pregunta.opciones.filter(Boolean).map((opcion, optionIndex) => (
                            <option key={`${opcion}-${optionIndex}`} value={opcion}>{opcion}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          className="form-control form-control-edu"
                          value={pregunta.respuestaCorrecta}
                          onChange={(event) => updateQuestion(questionIndex, 'respuestaCorrecta', event.target.value)}
                          placeholder="Respuesta exacta esperada"
                        />
                      )}
                    </div>
                  </div>

                  {pregunta.tipo === 'MULTIPLE_CHOICE' && (
                    <div className="mt-3">
                      <label className="form-label form-label-edu">Opciones *</label>
                      {pregunta.opciones.map((opcion, optionIndex) => (
                        <div key={`opcion-${questionIndex}-${optionIndex}`} className="input-group mb-2">
                          <span className="input-group-text">{optionIndex + 1}</span>
                          <input
                            type="text"
                            className="form-control form-control-edu"
                            value={opcion}
                            onChange={(event) => updateOption(questionIndex, optionIndex, event.target.value)}
                            placeholder={`Opcion ${optionIndex + 1}`}
                          />
                          <button
                            type="button"
                            className="btn btn-outline-danger"
                            onClick={() => removeOption(questionIndex, optionIndex)}
                            disabled={pregunta.opciones.length <= 2}
                            title="Quitar opcion"
                          >
                            <i className="bi bi-x-lg"></i>
                          </button>
                        </div>
                      ))}
                      <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => addOption(questionIndex)}>
                        <i className="bi bi-plus-lg me-1"></i>Agregar opcion
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="d-flex gap-3 mb-4">
              <button type="button" className="btn btn-outline-secondary" onClick={() => navigate(-1)}>
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary flex-grow-1" disabled={loading}>
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2"></span>
                    Guardando...
                  </>
                ) : (
                  <>
                    <i className="bi bi-check-lg me-2"></i>Crear actividad
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="col-lg-4">
            <div className="card-edu p-4">
              <h6 className="fw-semibold mb-3">
                <i className="bi bi-award me-2"></i>Correccion automatica
              </h6>
              <p className="text-muted small mb-3">
                La nota se calcula de 1 a 100 segun la cantidad de respuestas correctas.
              </p>
              <ul className="list-unstyled text-muted small mb-0">
                <li className="mb-2"><strong>Respuesta escrita:</strong> se compara con la respuesta correcta.</li>
                <li className="mb-2"><strong>Multiple choice:</strong> el alumno elige una opcion.</li>
                <li><strong>Fecha limite:</strong> cuando vence, queda bloqueada para alumnos.</li>
              </ul>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default ActividadForm;
