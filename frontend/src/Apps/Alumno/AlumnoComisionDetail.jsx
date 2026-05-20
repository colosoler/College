import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { comisionService } from '../../Services/api';
import '../../styles/custom-theme.css';

function getTipoBadgeClass(tipo) {
  const map = {
    PARCIAL: 'badge-tipo-parcial', PARCIAL_RESUELTO: 'badge-tipo-parcial',
    FINAL: 'badge-tipo-final', FINAL_RESUELTO: 'badge-tipo-final',
    PRACTICA: 'badge-tipo-practica', PRACTICA_RESUELTA: 'badge-tipo-practica',
    APUNTE: 'badge-tipo-apunte', RESUMEN: 'badge-tipo-resumen',
    GUIA: 'badge-tipo-guia', VIDEO: 'badge-tipo-video',
    PRESENTACION: 'badge-tipo-presentacion', OTRO: 'badge-tipo-otro',
  };
  return map[tipo] || 'badge-tipo-otro';
}

export const AlumnoComisionDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [comision, setComision] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      setLoading(true);
      const comisionRes = await comisionService.getById(id);
      const comisionData = comisionRes.data?.data || comisionRes.data;
      setComision(comisionData);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const showAlert = (text, type = 'success') => {
    setAlert({ text, type });
    setTimeout(() => setAlert(null), 3000);
  };

  const handleShare = async (material) => {
    const url = `${window.location.origin}/materiales/${material.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: material.titulo, url });
      } else {
        await navigator.clipboard.writeText(url);
        showAlert('Enlace copiado al portapapeles');
      }
    } catch { /* cancelled */ }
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
        <button className="btn btn-primary mt-3" onClick={() => navigate('/alumno/dashboard')}>
          Volver al inicio
        </button>
      </div>
    );
  }

  // Collect all materials from all materias in this comision
  const allMaterials = (comision.materias || []).flatMap(cm =>
    (cm.materiales || []).map(m => ({
      ...m,
      materiaNombre: cm.materia?.nombre || 'Sin materia',
      profesorNombre: cm.profesor ? `${cm.profesor.name} ${cm.profesor.surname}` : 'Sin profesor',
    }))
  );

  return (
    <div className="container py-4">
      {/* Header */}
      <div className="d-flex align-items-center mb-2">
        <button className="btn btn-outline-primary me-3" onClick={() => navigate('/alumno/dashboard')}>
          <i className="bi bi-arrow-left"></i>
        </button>
        <div className="flex-grow-1">
          <h1 className="h3 fw-bold text-primary-edu mb-0">{comision.nombre}</h1>
          <p className="text-muted mb-0">
            {comision.anio}° año — Turno {comision.turno}
          </p>
        </div>
      </div>

      {alert && (
        <div className={`alert alert-${alert.type} mt-3`}>{alert.text}</div>
      )}

      {/* Info */}
      <div className="card-edu p-3 mb-4 mt-3">
        <div className="row text-center">
          <div className="col-md-3">
            <small className="text-muted d-block">Año</small>
            <strong>{comision.anio}°</strong>
          </div>
          <div className="col-md-3">
            <small className="text-muted d-block">Turno</small>
            <strong>{comision.turno}</strong>
          </div>
          <div className="col-md-3">
            <small className="text-muted d-block">Materias</small>
            <strong>{(comision.materias || []).length}</strong>
          </div>
          <div className="col-md-3">
            <small className="text-muted d-block">Materiales</small>
            <strong>{allMaterials.length}</strong>
          </div>
        </div>
      </div>

      {comision.descripcion && (
        <p className="text-muted mb-4">{comision.descripcion}</p>
      )}

      {/* Materias list */}
      <h5 className="fw-semibold mb-3">
        <i className="bi bi-book me-2"></i>Materias
      </h5>
      {(comision.materias || []).length === 0 ? (
        <p className="text-muted">Esta comisión aún no tiene materias asignadas.</p>
      ) : (
        <div className="row g-3 mb-4">
          {(comision.materias || []).map(cm => (
            <div key={cm.id} className="col-md-6 col-lg-4">
              <div
                className="card-edu p-3 h-100"
                style={{ cursor: 'pointer' }}
                onClick={() => navigate(`/alumno/materia/${cm.materia?.id}`)}
              >
                <h6 className="fw-semibold mb-1">{cm.materia?.nombre}</h6>
                <p className="small text-muted mb-1">
                  <i className="bi bi-person me-1"></i>
                  {cm.profesor ? `${cm.profesor.name} ${cm.profesor.surname}` : 'Sin profesor'}
                </p>
                <div className="d-flex gap-2 flex-wrap">
                  <span className="badge bg-light text-dark">
                    {cm._count?.materiales || (cm.materiales || []).length} materiales
                  </span>
                  <span className="badge bg-primary">
                    {cm._count?.actividades || 0} actividades
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Materials */}
      <h5 className="fw-semibold mb-3">
        <i className="bi bi-file-earmark-text me-2"></i>Todos los materiales
      </h5>

      {allMaterials.length === 0 ? (
        <div className="text-center py-5">
          <i className="bi bi-folder2-open" style={{ fontSize: '4rem', color: 'var(--border-color)' }}></i>
          <h4 className="mt-3">Sin materiales aún</h4>
          <p className="text-muted">Los profesores todavía no subieron materiales a esta comisión</p>
        </div>
      ) : (
        <div className="row g-3">
          {allMaterials.map(material => (
            <div key={material.id} className="col-md-6 col-lg-4">
              <div className="card-edu material-card h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <span className={`badge-tipo ${getTipoBadgeClass(material.tipo)}`}>
                      {material.tipo?.replace('_', ' ')}
                    </span>
                    <small className="text-muted">
                      {material.fecha ? new Date(material.fecha).toLocaleDateString('es-AR') : ''}
                    </small>
                  </div>
                  <h6 className="material-title">{material.titulo}</h6>
                  {material.descripcion && (
                    <p className="text-muted small mb-2" style={{
                      overflow: 'hidden', textOverflow: 'ellipsis',
                      display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical'
                    }}>
                      {material.descripcion}
                    </p>
                  )}
                  <p className="small text-muted mb-1">
                    <i className="bi bi-book me-1"></i>{material.materiaNombre}
                  </p>
                  <p className="small text-muted mb-0">
                    <i className="bi bi-person me-1"></i>{material.profesorNombre}
                  </p>
                </div>
                <div className="card-footer bg-transparent border-top d-flex gap-2">
                  {material.archivo && (
                    <button type="button"
                       onClick={() => navigate(`/materiales/${material.id}`)}
                       className="btn btn-sm btn-primary flex-grow-1">
                      <i className="bi bi-eye me-1"></i>Ver
                    </button>
                  )}
                  <button className="btn btn-sm btn-outline-secondary"
                          onClick={() => handleShare(material)} title="Compartir">
                    <i className="bi bi-share"></i>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AlumnoComisionDetail;
