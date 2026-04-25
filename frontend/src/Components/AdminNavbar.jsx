import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../Contexts/AuthContext';
import { DeleteConfirm } from './DeleteConfirm';

export function AdminNavbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname.startsWith(path);

  return (
    <>
      <nav className="navbar navbar-expand-lg sticky-top shadow-sm" style={{ backgroundColor: '#1a3a1a' }}>
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center gap-2 text-white fw-bold" to="/admin/dashboard">
          <i className="bi bi-shield-lock-fill fs-4"></i>
          <span className="d-none d-sm-inline">CollegeUTNotas Admin</span>
        </Link>

        <button 
          className="navbar-toggler border-light" 
          type="button" 
          data-bs-toggle="collapse" 
          data-bs-target="#adminNavbar"
        >
          <span className="navbar-toggler-icon" style={{ filter: 'invert(1)' }}></span>
        </button>

        <div className="collapse navbar-collapse" id="adminNavbar">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            <li className="nav-item">
              <Link 
                className={`nav-link text-white px-3 mx-1 rounded ${isActive('/admin/dashboard') ? 'bg-white bg-opacity-25' : ''}`}
                to="/admin/dashboard"
              >
                <i className="bi bi-speedometer2 me-1"></i>
                Panel
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                className={`nav-link text-white px-3 mx-1 rounded ${isActive('/admin/materias') ? 'bg-white bg-opacity-25' : ''}`}
                to="/admin/materias"
              >
                <i className="bi bi-book me-1"></i>
                Materias
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                className={`nav-link text-white px-3 mx-1 rounded ${isActive('/admin/materias') ? 'bg-white bg-opacity-25' : ''}`}
                to="/admin/materias"
              >
                <i className="bi bi-book me-1"></i>
                Materias
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                className={`nav-link text-white px-3 mx-1 rounded ${isActive('/admin/materiales') ? 'bg-white bg-opacity-25' : ''}`}
                to="/admin/materiales"
              >
                <i className="bi bi-file-earmark-text me-1"></i>
                Materiales
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                className={`nav-link text-white px-3 mx-1 rounded ${isActive('/admin/comisiones') ? 'bg-white bg-opacity-25' : ''}`}
                to="/admin/comisiones"
              >
                <i className="bi bi-collection me-1"></i>
                Comisiones
              </Link>
            </li>
          </ul>

          <ul className="navbar-nav">
            <li className="nav-item d-flex align-items-center gap-3">
              <span className="text-white fw-semibold d-flex align-items-center gap-2">
                <i className="bi bi-person-circle"></i>
                {user?.name} {user?.surname}
              </span>
              <button 
                className="btn btn-outline-light btn-sm" 
                onClick={() => setShowLogoutConfirm(true)}
                title="Cerrar Sesión"
              >
                <i className="bi bi-box-arrow-right"></i>
              </button>
            </li>
          </ul>
        </div>
      </div>
    </nav>

      <DeleteConfirm
        show={showLogoutConfirm}
        onHide={() => setShowLogoutConfirm(false)}
        onConfirm={handleLogout}
        message="¿Estás seguro de que deseas cerrar sesión?"
        confirmText="cierre de sesión"
        buttonTitle="Cerrar sesión"
        danger={false}
      />
    </>
  );
}

export default AdminNavbar;
