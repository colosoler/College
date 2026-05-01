import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { actividadService } from '../../Services/api';
import '../../styles/custom-theme.css';

const formatDate = (date) => new Date(date).toLocaleString('es-AR', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export const ProfesorActividadDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [actividad, setActividad] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    const loadActividad = async () => {
      try {
        setLoading(true);
        const res = await actividadService.getByProfesor(id);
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

  const goBackToMateria = () => {
    if (actividad?.comisionId && actividad?.materiaId) {
      navigate(`/profesor/comision/${actividad.comisionId}/materia/${actividad.materiaId}`);
      return;
    }
    navigate('/profesor/comisiones');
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
        <button className="btn btn-primary mt-3" onClick={() => navigate('/profesor/comisiones')}>
          Volver a mis comisiones
        </button>
      </div>
    );
  }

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
        <span className={`badge ${actividad.vencida ? 'bg-secondary' : 'bg-success'} fs-6`}>
          {actividad.vencida ? 'Vencida' : 'Disponible'}
        </span>
      </div>

      {alert && <div className={`alert alert-${alert.type}`}>{alert.text}</div>}

      <div className="card-edu p-4 mb-4">
        <div className="row text-center">
          <div className="col-md-3">
            <small className="text-muted d-block mb-1">Preguntas</small>
            <strong className="fs-5">{actividad.totalPreguntas}</strong>
          </div>
          <div className="col-md-3">
            <small className="text-muted d-block mb-1">Entregas</small>
            <strong className="fs-5">{actividad.totalEntregas}</strong>
          </div>
          <div className="col-md-3">
            <small className="text-muted d-block mb-1">Fecha limite</small>
            <strong className="fs-6">{formatDate(actividad.fechaLimite)}</strong>
          </div>
          <div className="col-md-3">
            <small className="text-muted d-block mb-1">Comision</small>
            <strong className="fs-5">{actividad.comisionNombre}</strong>
          </div>
        </div>
      </div>

      {actividad.descripcion && (
        <div className="card-edu p-4 mb-4">
          <h5 className="fw-semibold mb-2">Indicaciones</h5>
          <p className="mb-0 text-muted">{actividad.descripcion}</p>
        </div>
      )}

      <h5 className="fw-semibold mb-3">
        <i className="bi bi-list-check me-2"></i>Preguntas y respuestas correctas
      </h5>
      <div className="mb-4">
        {(actividad.preguntas || []).map((pregunta, index) => (
          <div key={pregunta.id} className="card-edu p-3 mb-3">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <strong>Pregunta {index + 1}</strong>
              <span className="badge bg-light text-dark">
                {pregunta.tipo === 'MULTIPLE_CHOICE' ? 'Multiple choice' : 'Respuesta escrita'}
              </span>
            </div>
            <p className="mb-2">{pregunta.enunciado}</p>
            {pregunta.tipo === 'MULTIPLE_CHOICE' && pregunta.opciones?.length > 0 && (
              <div className="d-flex flex-wrap gap-2 mb-2">
                {pregunta.opciones.map((opcion) => (
                  <span key={opcion} className={`badge ${opcion === pregunta.respuestaCorrecta ? 'bg-success' : 'bg-light text-dark'}`}>
                    {opcion}
                  </span>
                ))}
              </div>
            )}
            <p className="small text-muted mb-0">
              <i className="bi bi-check-circle me-1 text-success"></i>
              Respuesta correcta: <strong>{pregunta.respuestaCorrecta}</strong>
            </p>
          </div>
        ))}
      </div>

      <h5 className="fw-semibold mb-3">
        <i className="bi bi-people me-2"></i>Entregas de alumnos
      </h5>
      {(actividad.entregas || []).length === 0 ? (
        <div className="text-center py-5">
          <i className="bi bi-inbox" style={{ fontSize: '4rem', color: 'var(--border-color)' }}></i>
          <h4 className="mt-3">Sin entregas todavia</h4>
          <p className="text-muted">Las entregas apareceran en esta seccion cuando los alumnos respondan.</p>
        </div>
      ) : (
        <div className="table-responsive card-edu p-0">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th>Alumno</th>
                <th>Nota</th>
                <th>Correctas</th>
                <th>Entregado</th>
              </tr>
            </thead>
            <tbody>
              {actividad.entregas.map((entrega) => {
                const correctas = entrega.respuestas?.filter((respuesta) => respuesta.correcta).length || 0;
                return (
                  <tr key={entrega.id}>
                    <td>
                      {entrega.alumno ? `${entrega.alumno.name} ${entrega.alumno.surname}` : 'Alumno'}
                      {entrega.alumno?.email && <div className="small text-muted">{entrega.alumno.email}</div>}
                    </td>
                    <td><span className="badge bg-primary fs-6">{entrega.nota}/100</span></td>
                    <td>{correctas} de {actividad.totalPreguntas}</td>
                    <td>{formatDate(entrega.submittedAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ProfesorActividadDetail;
