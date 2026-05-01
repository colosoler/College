import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../Contexts/AuthContext';
import { comisionService } from '../../Services/api';
import '../../styles/custom-theme.css';

export const AlumnoDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [comisiones, setComisiones] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await comisionService.getComisionesAlumno();
      const comisionesList = res.data?.data || res.data || [];
      setComisiones(Array.isArray(comisionesList) ? comisionesList : []);
    } catch (error) {
      console.error('Error cargando datos:', error);
    } finally {
      setLoading(false);
    }
  };

  // Flatten all materias from the student's comisiones for folder view
  const materiaFolders = {};
  comisiones.forEach(comision => {
    (comision.materias || []).forEach(cm => {
      const materiaId = cm.materia?.id || cm.materiaId || 0;
      const materiaName = cm.materia?.nombre || 'Sin materia';
      if (!materiaFolders[materiaId]) {
        materiaFolders[materiaId] = { nombre: materiaName, items: [] };
      }
      materiaFolders[materiaId].items.push({
        comision,
        comisionMateria: cm
      });
    });
  });

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4">
      {/* Header */}
      <div className="mb-4">
        <h1 className="h3 fw-bold" style={{ color: 'var(--primary-color)' }}>
          Hola, {user?.name} {user?.surname}
        </h1>
        <p className="text-muted">Panel de alumno — Tus materias y materiales</p>
      </div>

      {/* Stats */}
      <div className="row g-3 mb-4">
        <div className="col-md-6">
          <div className="card border-0 shadow-sm p-4">
            <div className="d-flex align-items-center">
              <div className="rounded-circle d-flex align-items-center justify-content-center me-3"
                   style={{ width: 48, height: 48, backgroundColor: 'rgba(45,90,39,0.1)' }}>
                <i className="bi bi-folder text-success fs-4"></i>
              </div>
              <div>
                <p className="text-muted mb-0 small">Materias</p>
                <h3 className="mb-0 fw-bold">{Object.keys(materiaFolders).length}</h3>
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card border-0 shadow-sm p-4">
            <div className="d-flex align-items-center">
              <div className="rounded-circle d-flex align-items-center justify-content-center me-3"
                   style={{ width: 48, height: 48, backgroundColor: 'rgba(139,105,20,0.1)' }}>
                <i className="bi bi-people text-warning fs-4"></i>
              </div>
              <div>
                <p className="text-muted mb-0 small">Comisiones</p>
                <h3 className="mb-0 fw-bold">{comisiones.length}</h3>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Materia Folders */}
      <h5 className="fw-semibold mb-3">
        <i className="bi bi-folder2-open me-2"></i>Mis Materias
      </h5>

      {Object.keys(materiaFolders).length === 0 ? (
        <div className="text-center py-5">
          <i className="bi bi-folder-x" style={{ fontSize: '4rem', color: '#ccc' }}></i>
          <h4 className="mt-3 text-muted">No tenés materias asignadas aún</h4>
          <p className="text-muted">El administrador te asignará a las comisiones correspondientes</p>
        </div>
      ) : (
        <div className="row g-3">
          {Object.entries(materiaFolders).map(([materiaId, folder]) => (
            <div key={materiaId} className="col-md-6 col-lg-4">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body">
                  <div className="d-flex align-items-center mb-3">
                    <div className="rounded-3 d-flex align-items-center justify-content-center me-3"
                         style={{ width: 48, height: 48, backgroundColor: 'var(--primary-color)', color: 'white' }}>
                      <i className="bi bi-folder-fill fs-5"></i>
                    </div>
                    <div>
                      <h6 className="fw-bold mb-0">{folder.nombre}</h6>
                      <small className="text-muted">{folder.items.length} comisión(es)</small>
                    </div>
                  </div>
                  
                  <div className="list-group list-group-flush">
                    {folder.items.map(({ comision, comisionMateria }) => (
                      <button
                        key={`${comision.id}-${comisionMateria.id}`}
                        className="list-group-item list-group-item-action border-0 px-0 py-2"
                        onClick={() => navigate(`/alumno/materia/${comisionMateria.materiaId || comisionMateria.materia?.id}`)}
                      >
                        <div className="d-flex justify-content-between align-items-center">
                          <div>
                            <span className="fw-semibold small">{comision.nombre}</span>
                            <br />
                            <small className="text-muted">
                              Prof. {comisionMateria.profesor?.name} {comisionMateria.profesor?.surname}
                            </small>
                            <div className="mt-1 d-flex gap-1 flex-wrap">
                              <span className="badge bg-light text-dark">{comisionMateria._count?.materiales || 0} materiales</span>
                              <span className="badge bg-primary">{comisionMateria._count?.actividades || 0} actividades</span>
                            </div>
                          </div>
                          <i className="bi bi-chevron-right text-muted"></i>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AlumnoDashboard;
