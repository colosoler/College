import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../Contexts/AuthContext';

export function ProfesorNavbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="navbar navbar-expand-lg sticky-top shadow-sm" style={{ backgroundColor: 'var(--primary-color)' }}>
      <div className="container">
        {/* Logo */}
        <Link className="navbar-brand d-flex align-items-center gap-2 text-white fw-bold" to="/profesor/dashboard">
          <i className="bi bi-mortarboard-fill fs-4"></i>
          <span className="d-none d-sm-inline">EduMateriales</span>
        </Link>

        {/* Toggle button */}
        <button 
          className="navbar-toggler border-light" 
          type="button" 
          data-bs-toggle="collapse" 
          data-bs-target="#profesorNavbar"
        >
          <span className="navbar-toggler-icon" style={{ filter: 'invert(1)' }}></span>
        </button>

        {/* Nav links */}
        <div className="collapse navbar-collapse" id="profesorNavbar">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            <li className="nav-item">
              <Link 
                className={`nav-link text-white px-3 mx-1 rounded ${isActive('/profesor/dashboard') ? 'bg-white bg-opacity-25' : ''}`}
                to="/profesor/dashboard"
              >
                <i className="bi bi-house-door me-1"></i>
                Inicio
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                className={`nav-link text-white px-3 mx-1 rounded ${isActive('/profesor/materiales') ? 'bg-white bg-opacity-25' : ''}`}
                to="/profesor/materiales"
              >
                <i className="bi bi-folder me-1"></i>
                Mis Materiales
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                className={`nav-link text-white px-3 mx-1 rounded ${isActive('/profesor/subir') ? 'bg-white bg-opacity-25' : ''}`}
                to="/profesor/subir"
              >
                <i className="bi bi-cloud-upload me-1"></i>
                Subir Material
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                className={`nav-link text-white px-3 mx-1 rounded ${isActive('/profesor/comisiones') ? 'bg-white bg-opacity-25' : ''}`}
                to="/profesor/comisiones"
              >
                <i className="bi bi-people me-1"></i>
                Comisiones
              </Link>
            </li>
          </ul>

          {/* User dropdown */}
          <ul className="navbar-nav">
            <li className="nav-item dropdown">
              <button 
                className="nav-link dropdown-toggle text-white d-flex align-items-center gap-2 btn btn-link"
                data-bs-toggle="dropdown"
                style={{ textDecoration: 'none' }}
              >
                <div 
                  className="rounded-circle d-flex align-items-center justify-content-center bg-white bg-opacity-25"
                  style={{ width: '36px', height: '36px' }}
                >
                  <i className="bi bi-person"></i>
                </div>
                <div className="d-none d-md-block text-start">
                  <div className="small fw-semibold">{user?.nombre || 'Profesor'}</div>
                  <span className="badge bg-warning text-dark" style={{ fontSize: '0.65rem' }}>
                    PROFESOR
                  </span>
                </div>
              </button>
              <ul className="dropdown-menu dropdown-menu-end shadow">
                <li>
                  <div className="dropdown-header">
                    <div className="fw-semibold">{user?.nombre}</div>
                    <small className="text-muted">{user?.email}</small>
                  </div>
                </li>
                <li><hr className="dropdown-divider" /></li>
                <li>
                  <Link className="dropdown-item" to="/profile">
                    <i className="bi bi-person me-2"></i>
                    Mi Perfil
                  </Link>
                </li>
                <li>
                  <Link className="dropdown-item" to="/settings">
                    <i className="bi bi-gear me-2"></i>
                    Configuración
                  </Link>
                </li>
                <li><hr className="dropdown-divider" /></li>
                <li>
                  <button className="dropdown-item text-danger" onClick={handleLogout}>
                    <i className="bi bi-box-arrow-right me-2"></i>
                    Cerrar Sesión
                  </button>
                </li>
              </ul>
            </li>
          </ul>
        </div>
      </div>
    </nav>
  );
}

export default ProfesorNavbar;
