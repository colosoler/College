import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { comisionService } from '../../Services/api';
import { useAuth } from '../../Contexts/AuthContext';
import '../../styles/custom-theme.css';

export const ComisionDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [comision, setComision] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await comisionService.getById(id);
      const data = res.data?.data || res.data;
      setComision(data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="spinner-border text-success"><span className="visually-hidden">Cargando...</span></div>
      </div>
    );
  }

  if (!comision) {
    return (
      <div className="container py-5 text-center">
        <h4>Comisión no encontrada</h4>
        <button className="btn btn-primary mt-3" onClick={() => navigate('/profesor/dashboard')}>
          Volver al Dashboard
        </button>
      </div>
    );
  }

  const alumnos = comision.alumnos || [];
  const materiasProfesor = (comision.materias || []).filter((cm) => String(cm.profesor?.id) === String(user?.id));

  return (
    <div className="container py-4">
      {/* Header */}
      <div className="d-flex align-items-center mb-4">
        <button className="btn btn-outline-primary me-3" onClick={() => navigate('/profesor/comisiones')}>
          <i className="bi bi-arrow-left"></i>
        </button>
        <div className="flex-grow-1">
          <h1 className="h3 fw-bold text-primary-edu mb-0">{comision.nombre}</h1>
          <p className="text-muted mb-0">
            {comision.anio}° año {comision.turno ? `— ${comision.turno}` : ''}
          </p>
        </div>
      </div>

      {/* Info Card */}
      <div className="card-edu p-4 mb-4">
        <div className="row text-center">
          <div className="col-md-3">
            <small className="text-muted d-block mb-1">Año</small>
            <strong className="fs-5">{comision.anio}°</strong>
          </div>
          <div className="col-md-3">
            <small className="text-muted d-block mb-1">Turno</small>
            <strong className="fs-5">{comision.turno || 'Sin especificar'}</strong>
          </div>
          <div className="col-md-3">
            <small className="text-muted d-block mb-1">Materias</small>
            <strong className="fs-5">{materiasProfesor.length}</strong>
          </div>
          <div className="col-md-3">
            <small className="text-muted d-block mb-1">Alumnos</small>
            <strong className="fs-5">{alumnos.length}</strong>
          </div>
        </div>
        {comision.descripcion && (
          <p className="text-muted mt-3 mb-0">{comision.descripcion}</p>
        )}
      </div>

      {/* Materias */}
      <h5 className="fw-semibold mb-3"><i className="bi bi-book me-2"></i>Materias asignadas ({materiasProfesor.length})</h5>
      {materiasProfesor.length > 0 ? (
        <div className="row g-3 mb-4">
          {materiasProfesor.map(cm => (
            <div key={cm.id} className="col-md-6 col-lg-4">
              <div className="card-edu p-3" style={{ cursor: 'pointer' }}
                   onClick={() => navigate(`/profesor/comision/${id}/materia/${cm.materia?.id}`)}>
                <h6 className="fw-semibold mb-1">{cm.materia?.nombre}</h6>
                <small className="text-muted">Prof: {cm.profesor?.name} {cm.profesor?.surname}</small>
                <div className="mt-2 d-flex gap-2 flex-wrap">
                  <span className="badge bg-secondary">{cm._count?.materiales || 0} materiales</span>
                  <span className="badge bg-primary">{cm._count?.actividades || 0} actividades</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-muted mb-4">No hay materias asignadas a esta comisión.</p>
      )}

      {/* Alumnos List */}
      <h5 className="fw-semibold mb-3"><i className="bi bi-people me-2"></i>Alumnos ({alumnos.length})</h5>
      {alumnos.length === 0 ? (
        <div className="text-center py-4">
          <i className="bi bi-people" style={{ fontSize: '3rem', color: 'var(--border-color)' }}></i>
          <h5 className="mt-3">Sin alumnos inscriptos</h5>
          <p className="text-muted">El administrador asignará alumnos a esta comisión</p>
        </div>
      ) : (
        <div className="card-edu">
          <div className="table-responsive">
            <table className="table table-hover mb-0">
              <thead style={{ backgroundColor: 'var(--background-alt)' }}>
                <tr>
                  <th className="border-0">Alumno</th>
                  <th className="border-0">Email</th>
                </tr>
              </thead>
              <tbody>
                {alumnos.map(item => {
                  const alumno = item.alumno || item;
                  return (
                    <tr key={item.id || alumno.id}>
                      <td>
                        <div className="d-flex align-items-center">
                          <div className="rounded-circle bg-success bg-opacity-10 d-flex align-items-center justify-content-center me-2"
                               style={{ width: 36, height: 36 }}>
                            <i className="bi bi-person text-success"></i>
                          </div>
                          <div className="fw-semibold">{alumno.name} {alumno.surname}</div>
                        </div>
                      </td>
                      <td className="align-middle">{alumno.email}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default ComisionDetail;
