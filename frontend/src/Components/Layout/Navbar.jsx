import React from 'react';
import { Navbar, Nav, Container, Dropdown, Badge } from 'react-bootstrap';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  FaGraduationCap, 
  FaHome, 
  FaBookmark, 
  FaBook, 
  FaUsers, 
  FaUpload,
  FaUser,
  FaSignOutAlt,
  FaCog
} from 'react-icons/fa';

const AppNavbar = ({ user, onLogout }) => {
  const location = useLocation();
  const navigate = useNavigate();
  
  const isProfesor = user?.role === 'PROFESOR';
  const isAlumno = user?.role === 'ALUMNO';

  const handleLogout = () => {
    onLogout && onLogout();
    navigate('/login');
  };

  // Links para profesor
  const profesorLinks = [
    { path: '/profesor/dashboard', label: 'Inicio', icon: FaHome },
    { path: '/profesor/materiales', label: 'Mis Materiales', icon: FaBook },
    { path: '/profesor/subir', label: 'Subir Material', icon: FaUpload },
    { path: '/profesor/comisiones', label: 'Comisiones', icon: FaUsers },
  ];

  // Links para alumno
  const alumnoLinks = [
    { path: '/alumno/dashboard', label: 'Inicio', icon: FaHome },
    { path: '/alumno/materiales', label: 'Materiales', icon: FaBook },
    { path: '/alumno/favoritos', label: 'Favoritos', icon: FaBookmark },
  ];

  const links = isProfesor ? profesorLinks : alumnoLinks;

  return (
    <Navbar 
      expand="lg" 
      sticky="top"
      className="shadow-sm"
      style={{ 
        backgroundColor: 'var(--primary-color)',
      }}
    >
      <Container>
        {/* Logo y nombre */}
        <Navbar.Brand 
          as={Link} 
          to={isProfesor ? '/profesor/dashboard' : '/alumno/dashboard'}
          className="d-flex align-items-center gap-2 text-white fw-bold"
        >
          <FaGraduationCap size={28} />
          <span className="d-none d-sm-inline">EduMateriales</span>
        </Navbar.Brand>

        <Navbar.Toggle 
          aria-controls="main-navbar"
          style={{ borderColor: 'rgba(255,255,255,0.5)' }}
        >
          <span className="navbar-toggler-icon" style={{ filter: 'invert(1)' }}></span>
        </Navbar.Toggle>

        <Navbar.Collapse id="main-navbar">
          <Nav className="me-auto">
            {links.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.path;
              
              return (
                <Nav.Link
                  key={link.path}
                  as={Link}
                  to={link.path}
                  className={`d-flex align-items-center gap-2 mx-1 px-3 py-2 rounded ${
                    isActive ? 'bg-white bg-opacity-25' : ''
                  }`}
                  style={{ 
                    color: 'white',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <Icon size={16} />
                  <span>{link.label}</span>
                </Nav.Link>
              );
            })}
          </Nav>

          {/* User dropdown */}
          <Nav>
            <Dropdown align="end">
              <Dropdown.Toggle
                variant="link"
                className="d-flex align-items-center gap-2 text-white text-decoration-none"
                style={{ boxShadow: 'none' }}
              >
                <div 
                  className="rounded-circle d-flex align-items-center justify-content-center"
                  style={{ 
                    width: '36px', 
                    height: '36px', 
                    backgroundColor: 'rgba(255,255,255,0.2)'
                  }}
                >
                  <FaUser size={16} />
                </div>
                <div className="d-none d-md-block text-start">
                  <div className="small fw-semibold">{user?.nombre || 'Usuario'}</div>
                  <div className="small opacity-75">
                    <Badge 
                      bg={isProfesor ? 'warning' : 'info'} 
                      className="text-dark"
                      style={{ fontSize: '0.65rem' }}
                    >
                      {user?.role || 'ROL'}
                    </Badge>
                  </div>
                </div>
              </Dropdown.Toggle>

              <Dropdown.Menu className="shadow">
                <Dropdown.Header>
                  <div className="fw-semibold">{user?.nombre}</div>
                  <small className="text-muted">{user?.email}</small>
                </Dropdown.Header>
                <Dropdown.Divider />
                <Dropdown.Item as={Link} to="/perfil">
                  <FaUser className="me-2" /> Mi Perfil
                </Dropdown.Item>
                <Dropdown.Item as={Link} to="/configuracion">
                  <FaCog className="me-2" /> Configuración
                </Dropdown.Item>
                <Dropdown.Divider />
                <Dropdown.Item 
                  onClick={handleLogout}
                  className="text-danger"
                >
                  <FaSignOutAlt className="me-2" /> Cerrar Sesión
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default AppNavbar;
