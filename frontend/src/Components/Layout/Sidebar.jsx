import React, { useState } from 'react';
import { Nav, Collapse } from 'react-bootstrap';
import { Link, useLocation } from 'react-router-dom';
import { 
  FaHome, 
  FaBookmark, 
  FaBook, 
  FaUsers, 
  FaUpload,
  FaChevronDown,
  FaChevronRight,
  FaFolder,
  FaFolderOpen
} from 'react-icons/fa';

const Sidebar = ({ user, comisiones = [], carpetasFavoritos = [] }) => {
  const location = useLocation();
  const [openSections, setOpenSections] = useState({
    comisiones: true,
    carpetas: true
  });
  
  const isProfesor = user?.role === 'PROFESOR';

  const toggleSection = (section) => {
    setOpenSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const isActive = (path) => location.pathname === path;

  return (
    <div 
      className="sidebar d-flex flex-column h-100"
      style={{ 
        width: '260px',
        backgroundColor: 'var(--bg-white)',
        borderRight: '1px solid var(--border-color)'
      }}
    >
      {/* Main navigation */}
      <Nav className="flex-column p-3">
        {isProfesor ? (
          <>
            {/* Profesor Navigation */}
            <Nav.Link
              as={Link}
              to="/profesor/dashboard"
              className={`sidebar-link d-flex align-items-center gap-2 rounded mb-1 ${
                isActive('/profesor/dashboard') ? 'active' : ''
              }`}
            >
              <FaHome /> Inicio
            </Nav.Link>
            
            <Nav.Link
              as={Link}
              to="/profesor/subir"
              className={`sidebar-link d-flex align-items-center gap-2 rounded mb-1 ${
                isActive('/profesor/subir') ? 'active' : ''
              }`}
            >
              <FaUpload /> Subir Material
            </Nav.Link>

            {/* Comisiones section */}
            <div className="mt-3">
              <div 
                className="sidebar-section-header d-flex align-items-center justify-content-between px-2 py-2 rounded"
                onClick={() => toggleSection('comisiones')}
                style={{ cursor: 'pointer' }}
              >
                <span className="small fw-semibold text-muted text-uppercase">
                  <FaUsers className="me-2" />
                  Mis Comisiones
                </span>
                {openSections.comisiones ? <FaChevronDown size={12} /> : <FaChevronRight size={12} />}
              </div>
              
              <Collapse in={openSections.comisiones}>
                <div>
                  <Nav className="flex-column ms-3">
                    {comisiones.length > 0 ? (
                      comisiones.map((comision) => (
                        <Nav.Link
                          key={comision.id}
                          as={Link}
                          to={`/profesor/comision/${comision.id}`}
                          className={`sidebar-link small d-flex align-items-center gap-2 rounded py-1 ${
                            isActive(`/profesor/comision/${comision.id}`) ? 'active' : ''
                          }`}
                        >
                          <FaBook size={12} />
                          <span className="text-truncate">{comision.nombre}</span>
                        </Nav.Link>
                      ))
                    ) : (
                      <small className="text-muted px-2 py-1">
                        No hay comisiones
                      </small>
                    )}
                    <Nav.Link
                      as={Link}
                      to="/profesor/comisiones"
                      className="sidebar-link small text-primary rounded py-1"
                    >
                      + Gestionar comisiones
                    </Nav.Link>
                  </Nav>
                </div>
              </Collapse>
            </div>
          </>
        ) : (
          <>
            {/* Alumno Navigation */}
            <Nav.Link
              as={Link}
              to="/alumno/dashboard"
              className={`sidebar-link d-flex align-items-center gap-2 rounded mb-1 ${
                isActive('/alumno/dashboard') ? 'active' : ''
              }`}
            >
              <FaHome /> Inicio
            </Nav.Link>
            
            <Nav.Link
              as={Link}
              to="/alumno/materiales"
              className={`sidebar-link d-flex align-items-center gap-2 rounded mb-1 ${
                isActive('/alumno/materiales') ? 'active' : ''
              }`}
            >
              <FaBook /> Todos los Materiales
            </Nav.Link>

            {/* Favoritos section */}
            <div className="mt-3">
              <div 
                className="sidebar-section-header d-flex align-items-center justify-content-between px-2 py-2 rounded"
                onClick={() => toggleSection('carpetas')}
                style={{ cursor: 'pointer' }}
              >
                <span className="small fw-semibold text-muted text-uppercase">
                  <FaBookmark className="me-2" />
                  Favoritos
                </span>
                {openSections.carpetas ? <FaChevronDown size={12} /> : <FaChevronRight size={12} />}
              </div>
              
              <Collapse in={openSections.carpetas}>
                <div>
                  <Nav className="flex-column ms-3">
                    <Nav.Link
                      as={Link}
                      to="/alumno/favoritos"
                      className={`sidebar-link small d-flex align-items-center gap-2 rounded py-1 ${
                        isActive('/alumno/favoritos') ? 'active' : ''
                      }`}
                    >
                      <FaBookmark size={12} />
                      <span>Todos los favoritos</span>
                    </Nav.Link>
                    
                    {carpetasFavoritos.map((carpeta) => (
                      <Nav.Link
                        key={carpeta.id}
                        as={Link}
                        to={`/alumno/favoritos/carpeta/${carpeta.id}`}
                        className={`sidebar-link small d-flex align-items-center gap-2 rounded py-1 ${
                          isActive(`/alumno/favoritos/carpeta/${carpeta.id}`) ? 'active' : ''
                        }`}
                      >
                        {isActive(`/alumno/favoritos/carpeta/${carpeta.id}`) ? (
                          <FaFolderOpen size={12} />
                        ) : (
                          <FaFolder size={12} />
                        )}
                        <span className="text-truncate">{carpeta.nombre}</span>
                        <span className="badge bg-secondary ms-auto">
                          {carpeta._count?.favoritos || 0}
                        </span>
                      </Nav.Link>
                    ))}
                  </Nav>
                </div>
              </Collapse>
            </div>

            {/* Materias section - grouped by profesor/comision */}
            <div className="mt-3">
              <div 
                className="sidebar-section-header d-flex align-items-center justify-content-between px-2 py-2 rounded"
                onClick={() => toggleSection('comisiones')}
                style={{ cursor: 'pointer' }}
              >
                <span className="small fw-semibold text-muted text-uppercase">
                  <FaUsers className="me-2" />
                  Mis Comisiones
                </span>
                {openSections.comisiones ? <FaChevronDown size={12} /> : <FaChevronRight size={12} />}
              </div>
              
              <Collapse in={openSections.comisiones}>
                <div>
                  <Nav className="flex-column ms-3">
                    {comisiones.length > 0 ? (
                      comisiones.map((comision) => (
                        <Nav.Link
                          key={comision.id}
                          as={Link}
                          to={`/alumno/comision/${comision.id}`}
                          className={`sidebar-link small d-flex align-items-center gap-2 rounded py-1 ${
                            isActive(`/alumno/comision/${comision.id}`) ? 'active' : ''
                          }`}
                        >
                          <FaBook size={12} />
                          <span className="text-truncate">
                            {comision.materia} - {comision.nombre}
                          </span>
                        </Nav.Link>
                      ))
                    ) : (
                      <small className="text-muted px-2 py-1">
                        No est&apos;s inscripto en comisiones
                      </small>
                    )}
                  </Nav>
                </div>
              </Collapse>
            </div>
          </>
        )}
      </Nav>

      {/* Footer */}
      <div className="mt-auto p-3 border-top">
        <small className="text-muted">
          EduMateriales v2.0
        </small>
      </div>

      <style>{`
        .sidebar-link {
          color: var(--text-secondary);
          padding: 0.5rem 0.75rem;
          transition: all 0.2s ease;
        }
        
        .sidebar-link:hover {
          background-color: var(--bg-light);
          color: var(--primary-color);
        }
        
        .sidebar-link.active {
          background-color: var(--primary-light);
          color: var(--primary-color);
          font-weight: 500;
        }
        
        .sidebar-section-header:hover {
          background-color: var(--bg-light);
        }
      `}</style>
    </div>
  );
};

export default Sidebar;
