import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { comisionService } from '../../Services/api';
import '../../styles/custom-theme.css';

export const GestionComisiones = () => {
  const navigate = useNavigate();
  const [comisionMaterias, setComisionMaterias] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await comisionService.getMyComisiones();
      const cmList = res.data?.data || res.data || [];
      setComisionMaterias(Array.isArray(cmList) ? cmList : []);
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

  return (
    <div className="container py-4">
      <div className="mb-4">
        <h1 className="h3 fw-bold text-primary-edu">
          <i className="bi bi-book me-2"></i>Mis Materias Asignadas
        </h1>
        <p className="text-muted">Materias que te asignó el administrador en cada comisión</p>
      </div>

      {comisionMaterias.length === 0 ? (
        <div className="text-center py-5">
          <i className="bi bi-book" style={{ fontSize: '4rem', color: 'var(--border-color)' }}></i>
          <h4 className="mt-3">No tenés materias asignadas</h4>
          <p className="text-muted">El administrador te asignará a las comisiones correspondientes</p>
        </div>
      ) : (
        <div className="row g-4">
          {comisionMaterias.map(cm => (
            <div key={cm.id} className="col-md-6 col-lg-4">
              <div className="card-edu h-100" style={{ cursor: 'pointer' }}
                   onClick={() => navigate(`/profesor/comision/${cm.comision?.id || cm.comisionId}`)}>
                <div className="card-body">
                  <h5 className="card-title fw-semibold mb-1">{cm.materia?.nombre}</h5>
                  <p className="text-muted small mb-3">
                    Comisión: {cm.comision?.nombre} — {cm.comision?.anio}° año {cm.comision?.turno ? `(${cm.comision.turno})` : ''}
                  </p>
                  <div className="text-center">
                    <p className="mb-0 fw-bold">{cm._count?.materiales || 0}</p>
                    <small className="text-muted">Materiales</small>
                  </div>
                </div>
                <div className="card-footer bg-transparent border-0 pt-0 text-center">
                  <small className="text-primary-edu">
                    <i className="bi bi-eye me-1"></i>Ver Comisión
                  </small>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default GestionComisiones;
