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

  const groupedComisiones = comisionMaterias.reduce((groups, cm) => {
    const commission = cm.comision;
    if (!commission) return groups;
    if (!groups[commission.id]) {
      groups[commission.id] = {
        ...commission,
        materias: [],
      };
    }
    groups[commission.id].materias.push(cm.materia);
    return groups;
  }, {});

  const commissionGroups = Object.values(groupedComisiones);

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
          {commissionGroups.map((commission) => (
            <div key={commission.id} className="col-md-6 col-lg-4">
              <div className="card-edu h-100" style={{ cursor: 'pointer' }}
                   onClick={() => navigate(`/profesor/comision/${commission.id}`)}>
                <div className="card-body">
                  <h5 className="card-title fw-semibold mb-1">{commission.nombre}</h5>
                  <p className="text-muted small mb-3">
                    {commission.anio}° año {commission.turno ? `— ${commission.turno}` : ''}
                  </p>
                  <div className="mb-3">
                    <span className="badge bg-secondary me-2">{commission.materias.length} materias</span>
                  </div>
                  <div className="text-center">
                    <p className="mb-0 fw-bold">{commission.materias.map((m) => m?.nombre).join(', ')}</p>
                    <small className="text-muted">Presioná para ver materias</small>
                  </div>
                </div>
                <div className="card-footer bg-transparent border-0 pt-0 text-center">
                  <small className="text-primary-edu">
                    <i className="bi bi-folder2-open me-1"></i>Ver materias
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
