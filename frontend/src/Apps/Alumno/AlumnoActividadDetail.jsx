import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { actividadService } from '../../Services/api';
import '../../styles/custom-theme.css';

const formatDate = (date) => new Date(date).toLocaleString('es-AR', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function getEstadoBadge(estado) {
  if (estado === 'entregada') return { className: 'bg-primary', label: 'Entregada' };
  if (estado === 'vencida') return { className: 'bg-secondary', label: 'Vencida' };
  return { className: 'bg-warning text-dark', label: 'Pendiente' };
}

export const AlumnoActividadDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [actividad, setActividad] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    const loadActividad = async () => {
      try {
        setLoading(true);
        const res = await actividadService.getByAlumno(id);
        setActividad(res.data?.data || res.data);
      } catch (error) {
        console.error('Error cargando actividad:', error);
        setAlert({ text: 'No se pudo cargar la actividad', type: 'danger' });
      } finally {
        setLoading(false);
      }
    };

    loadActividad();
  }, [id]);

  const respuestasEntregadas = useMemo(() => {
    const map = new Map();
    actividad?.entrega?.respuestas?.forEach((respuesta) => {
      map.set(respuesta.preguntaId, respuesta);
    });
    return map;
  }, [actividad]);

  const showAlert = (text, type = 'success') => {
    setAlert({ text, type });
    setTimeout(() => setAlert(null), 4000);
  };

  const handleAnswerChange = (questionId, value) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const validateAnswers = () => {
    const unanswered = (actividad?.preguntas || []).find((pregunta) => !String(answers[pregunta.id] || '').trim());
    return unanswered ? 'Debes responder todas las preguntas antes de entregar' : null;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationError = validateAnswers();
    if (validationError) {
      showAlert(validationError, 'warning');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        respuestas: actividad.preguntas.map((pregunta) => ({
          preguntaId: pregunta.id,
          respuesta: String(answers[pregunta.id] || '').trim(),
        })),
      };
      const res = await actividadService.submit(id, payload);
      setActividad(res.data?.data || res.data);
      showAlert('Actividad entregada correctamente');
    } catch (error) {
      console.error('Error entregando actividad:', error);
      showAlert(error.response?.data?.message || error.response?.data?.error || 'No se pudo entregar la actividad', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const goBackToMateria = () => {
    if (actividad?.materiaId) {
      navigate(`/alumno/materia/${actividad.materiaId}`);
      return;
    }
    navigate('/alumno/dashboard');
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="spinner-border text-success"><span className="visually-hidden">Cargando...</span></div>
      </div>
    );
  }

  if (!actividad) {
    return (
      <div className="container py-5 text-center">
        <h4>Actividad no encontrada</h4>
        <button className="btn btn-primary mt-3" onClick={() => navigate('/alumno/dashboard')}>
          Volver al inicio
        </button>
      </div>
    );
  }

  const badge = getEstadoBadge(actividad.estado);
  const canSubmit = actividad.estado === 'pendiente';

  return (
    <div className="container py-4">
      <div className="d-flex align-items-center mb-4">
        <button className="btn btn-outline-primary me-3" onClick={goBackToMateria}>
          <i className="bi bi-arrow-left"></i>
        </button>
        <div className="flex-grow-1">
          <h1 className="h3 fw-bold text-primary-edu mb-1">{actividad.titulo}</h1>
          <p className="text-muted mb-0">
            {actividad.comisionNombre} - {actividad.materiaNombre}
          </p>
        </div>
        <span className={`badge ${badge.className} fs-6`}>{badge.label}</span>
      </div>

      {alert && (
        <div className={`alert alert-${alert.type} alert-dismissible fade show`}>
          {alert.text}
          <button type="button" className="btn-close" onClick={() => setAlert(null)}></button>
        </div>
      )}

      <div className="card-edu p-4 mb-4">
        <div className="row text-center">
          <div className="col-md-4">
            <small className="text-muted d-block mb-1">Fecha limite</small>
            <strong className="fs-6">{formatDate(actividad.fechaLimite)}</strong>
          </div>
          <div className="col-md-4">
            <small className="text-muted d-block mb-1">Preguntas</small>
            <strong className="fs-5">{actividad.totalPreguntas}</strong>
          </div>
          <div className="col-md-4">
            <small className="text-muted d-block mb-1">Nota</small>
            <strong className="fs-5">{actividad.entrega ? `${actividad.entrega.nota}/100` : '-'}</strong>
          </div>
        </div>
      </div>

      {actividad.descripcion && (
        <div className="card-edu p-4 mb-4">
          <h5 className="fw-semibold mb-2">Indicaciones</h5>
          <p className="mb-0 text-muted">{actividad.descripcion}</p>
        </div>
      )}

      {actividad.estado === 'vencida' && (
        <div className="alert alert-secondary">
          Esta actividad esta vencida y ya no puede completarse.
        </div>
      )}

      {actividad.estado === 'entregada' && actividad.entrega && (
        <div className="alert alert-success">
          Entregaste esta actividad el {formatDate(actividad.entrega.submittedAt)}. Nota final: <strong>{actividad.entrega.nota}/100</strong>.
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {(actividad.preguntas || []).map((pregunta, index) => {
          const respuestaEntregada = respuestasEntregadas.get(pregunta.id);
          return (
            <div key={pregunta.id} className="card-edu p-4 mb-3">
              <div className="d-flex justify-content-between align-items-start mb-3">
                <h5 className="fw-semibold mb-0">Pregunta {index + 1}</h5>
                <span className="badge bg-light text-dark">
                  {pregunta.tipo === 'MULTIPLE_CHOICE' ? 'Multiple choice' : 'Respuesta escrita'}
                </span>
              </div>
              <p className="mb-3">{pregunta.enunciado}</p>

              {canSubmit && pregunta.tipo === 'MULTIPLE_CHOICE' && (
                <div className="d-grid gap-2">
                  {(pregunta.opciones || []).map((opcion) => (
                    <label key={opcion} className="border rounded p-3 d-flex align-items-center gap-2">
                      <input
                        type="radio"
                        name={`pregunta-${pregunta.id}`}
                        value={opcion}
                        checked={answers[pregunta.id] === opcion}
                        onChange={(event) => handleAnswerChange(pregunta.id, event.target.value)}
                      />
                      <span>{opcion}</span>
                    </label>
                  ))}
                </div>
              )}

              {canSubmit && pregunta.tipo === 'ABIERTA' && (
                <textarea
                  className="form-control form-control-edu"
                  rows={3}
                  value={answers[pregunta.id] || ''}
                  onChange={(event) => handleAnswerChange(pregunta.id, event.target.value)}
                  placeholder="Escribe tu respuesta..."
                />
              )}

              {!canSubmit && respuestaEntregada && (
                <div className={`alert ${respuestaEntregada.correcta ? 'alert-success' : 'alert-warning'} mb-0`}>
                  <div className="fw-semibold mb-1">
                    {respuestaEntregada.correcta ? 'Respuesta correcta' : 'Respuesta incorrecta'}
                  </div>
                  <div>{respuestaEntregada.respuesta}</div>
                </div>
              )}

              {!canSubmit && !respuestaEntregada && (
                <div className="alert alert-secondary mb-0">No hubo respuesta registrada.</div>
              )}
            </div>
          );
        })}

        {canSubmit && (
          <div className="d-flex gap-3 mb-4">
            <button type="button" className="btn btn-outline-secondary" onClick={goBackToMateria}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary flex-grow-1" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2"></span>
                  Entregando...
                </>
              ) : (
                <>
                  <i className="bi bi-send me-2"></i>Entregar actividad
                </>
              )}
            </button>
          </div>
        )}
      </form>
    </div>
  );
};

export default AlumnoActividadDetail;
