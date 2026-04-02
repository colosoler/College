import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../Contexts/AuthContext';
import { materialService, comisionService } from '../../Services/api';
import '../../styles/custom-theme.css';

export const ProfesorDashboard = () => {
  const { user } = useAuth();
  const [comisionMaterias, setComisionMaterias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalMateriales: 0, totalAsignaciones: 0 });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [materialesRes, comisionesRes] = await Promise.all([
        materialService.getByProfesor(),
        comisionService.getMyComisiones()
      ]);

      const materialesData = materialesRes.data;
      const cmList = comisionesRes.data?.data || comisionesRes.data || [];
      setComisionMaterias(Array.isArray(cmList) ? cmList : []);

      setStats({
        totalMateriales: materialesData?.total || materialesData?.data?.length || 0,
        totalAsignaciones: cmList.length
      });
    } catch (error) {
      console.error('Error cargando datos:', error);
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
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h3 fw-bold" style={{ color: 'var(--primary-color)' }}>
            Hola, {user?.name} {user?.surname}
          </h1>
          <p className="text-muted">Panel del Profesor — Gestioná tus materiales</p>
        </div>
        <Link to="/profesor/subir" className="btn btn-primary">
          <i className="bi bi-cloud-upload me-2"></i>Subir Material
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="row g-3 mb-4">
        <div className="col-md-6">
          <div className="card-edu p-4">
            <div className="d-flex align-items-center">
              <div className="rounded-circle d-flex align-items-center justify-content-center me-3"
                   style={{ width: 48, height: 48, backgroundColor: 'rgba(45,90,39,0.1)' }}>
                <i className="bi bi-file-earmark-text text-success fs-4"></i>
              </div>
              <div>
                <p className="text-muted mb-0 small">Materiales</p>
                <h3 className="mb-0 fw-bold">{stats.totalMateriales}</h3>
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card-edu p-4">
            <div className="d-flex align-items-center">
              <div className="rounded-circle d-flex align-items-center justify-content-center me-3"
                   style={{ width: 48, height: 48, backgroundColor: 'rgba(139,105,20,0.1)' }}>
                <i className="bi bi-people text-warning fs-4"></i>
              </div>
              <div>
                <p className="text-muted mb-0 small">Materias Asignadas</p>
                <h3 className="mb-0 fw-bold">{stats.totalAsignaciones}</h3>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="row g-3 mb-4">
        <div className="col-md-6">
          <Link to="/profesor/subir" className="card-edu p-4 text-center text-decoration-none d-block h-100">
            <i className="bi bi-cloud-upload fs-1 text-primary-edu"></i>
            <h6 className="mt-2 fw-semibold text-primary-edu">Subir Material</h6>
            <small className="text-muted">Compartí contenido con tus alumnos</small>
          </Link>
        </div>
        <div className="col-md-6">
          <Link to="/profesor/materiales" className="card-edu p-4 text-center text-decoration-none d-block h-100">
            <i className="bi bi-folder fs-1 text-primary-edu"></i>
            <h6 className="mt-2 fw-semibold text-primary-edu">Mis Materiales</h6>
            <small className="text-muted">Revisá y editá tus materiales</small>
          </Link>
        </div>
      </div>

      {/* Mis Materias Asignadas */}
      <h5 className="fw-semibold mb-3"><i className="bi bi-book me-2"></i>Mis Materias Asignadas</h5>
      {comisionMaterias.length === 0 ? (
        <div className="text-center py-5">
          <i className="bi bi-book" style={{ fontSize: '4rem', color: 'var(--border-color)' }}></i>
          <h4 className="mt-3">No tenés materias asignadas</h4>
          <p className="text-muted">El administrador te asignará a las comisiones correspondientes</p>
        </div>
      ) : (
        <div className="row g-3">
          {comisionMaterias.map(cm => (
            <div key={cm.id} className="col-md-6 col-lg-4">
              <div className="card-edu h-100">
                <div className="card-body">
                  <h6 className="fw-semibold mb-1">{cm.materia?.nombre}</h6>
                  <p className="text-muted small mb-2">
                    Comisión: {cm.comision?.nombre} — {cm.comision?.anio}° año {cm.comision?.turno ? `(${cm.comision.turno})` : ''}
                  </p>
                  <div className="text-center">
                    <p className="mb-0 fw-bold">{cm._count?.materiales || 0}</p>
                    <small className="text-muted">Materiales</small>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProfesorDashboard;
