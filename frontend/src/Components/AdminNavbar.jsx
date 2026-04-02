import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../Contexts/AuthContext';

export function AdminNavbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname.startsWith(path);

  return (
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
          </ul>

          <ul className="navbar-nav">
            <li className="nav-item d-flex align-items-center gap-3">
              <span className="text-white fw-semibold d-flex align-items-center gap-2">
                <i className="bi bi-person-circle"></i>
                {user?.name} {user?.surname}
              </span>
              <button 
                className="btn btn-outline-light btn-sm" 
                onClick={handleLogout}
                title="Cerrar Sesión"
              >
                <i className="bi bi-box-arrow-right"></i>
              </button>
            </li>
          </ul>
        </div>
      </div>
    </nav>
  );
}

export default AdminNavbar;
