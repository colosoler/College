import './App.css'
import { Routes, Route, useLocation, Navigate } from 'react-router-dom'

// Auth pages
import { LoginPage } from './Apps/LoginPage'

// Profesor pages
import { ProfesorDashboard } from './Apps/Profesor/ProfesorDashboard'
import { GestionComisiones } from './Apps/Profesor/GestionComisiones'
import { MaterialForm } from './Apps/Profesor/MaterialForm'
import { ProfesorMateriales } from './Apps/Profesor/ProfesorMateriales'
import { ComisionDetail } from './Apps/Profesor/ComisionDetail'
import { ProfesorMateriaDetail } from './Apps/Profesor/ProfesorMateriaDetail'

// Alumno pages
import { AlumnoDashboard } from './Apps/Alumno/AlumnoDashboard'
import { AlumnoMateriales } from './Apps/Alumno/AlumnoMateriales'
import { AlumnoComisionDetail } from './Apps/Alumno/AlumnoComisionDetail'
import { AlumnoMateriaDetail } from './Apps/Alumno/AlumnoMateriaDetail'

// Admin pages
import { AdminDashboard } from './Apps/Admin/AdminDashboard'
import { AdminMaterias } from './Apps/Admin/AdminMaterias'
import { AdminComisiones } from './Apps/Admin/AdminComisiones'
import { AdminMateriales } from './Apps/Admin/AdminMateriales'

// Common pages
import { ProfilePage } from './Apps/ProfilePage'
import { SettingsPage } from './Apps/SettingsPage'

// Components
import { Navbar } from './Components/Navbar'
import { ProfesorNavbar } from './Components/ProfesorNavbar'
import { AlumnoNavbar } from './Components/AlumnoNavbar'
import { AdminNavbar } from './Components/AdminNavbar'
import { Footer } from './Components/Footer'
import { AuthProvider, useAuth } from './Contexts/AuthContext'
import { PrivateRoute } from './Components/PrivateRoute'

import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import './styles/custom-theme.css';

// Role-based redirect component
function RoleBasedRedirect() {
  const { user, isAuthenticated } = useAuth();
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  if (user?.role === 'ADMIN') {
    return <Navigate to="/admin/dashboard" replace />;
  }
  
  if (user?.role === 'PROFESOR') {
    return <Navigate to="/profesor/dashboard" replace />;
  }
  
  return <Navigate to="/alumno/dashboard" replace />;
}

// Dynamic navbar based on role
function DynamicNavbar() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  
  if (location.pathname === '/login') return null;
  
  if (!isAuthenticated) {
    return <Navbar />;
  }
  
  if (user?.role === 'ADMIN') {
    return <AdminNavbar />;
  }
  
  if (user?.role === 'PROFESOR') {
    return <ProfesorNavbar />;
  }
  
  return <AlumnoNavbar />;
}

function App() {
  const location = useLocation();

  const hideFooter = location.pathname === '/login';

  return (
    <>
      <AuthProvider>
        <div className="d-flex flex-column" style={{ minHeight: '100vh' }}>
          <DynamicNavbar />
          <main className='flex-grow-1'>
            <Routes>
              {/* Rutas públicas */}
              <Route path="/login" element={<LoginPage/>} />
              
              {/* Redirect raíz según rol */}
              <Route path="/" element={<RoleBasedRedirect />} />

              {/* ========== RUTAS ADMIN ========== */}
              <Route path="/admin/dashboard" element={
                <PrivateRoute requiredRole="ADMIN">
                  <AdminDashboard/>
                </PrivateRoute>
              } />
              <Route path="/admin/materias" element={
                <PrivateRoute requiredRole="ADMIN">
                  <AdminMaterias/>
                </PrivateRoute>
              } />
              <Route path="/admin/materiales" element={
                <PrivateRoute requiredRole="ADMIN">
                  <AdminMateriales/>
                </PrivateRoute>
              } />
              <Route path="/admin/comisiones" element={
                <PrivateRoute requiredRole="ADMIN">
                  <AdminComisiones/>
                </PrivateRoute>
              } />

              {/* ========== RUTAS PROFESOR ========== */}
              <Route path="/profesor/dashboard" element={
                <PrivateRoute requiredRole="PROFESOR">
                  <ProfesorDashboard/>
                </PrivateRoute>
              } />
              <Route path="/profesor/materiales" element={
                <PrivateRoute requiredRole="PROFESOR">
                  <ProfesorMateriales/>
                </PrivateRoute>
              } />
              <Route path="/profesor/subir" element={
                <PrivateRoute requiredRole="PROFESOR">
                  <MaterialForm/>
                </PrivateRoute>
              } />
              <Route path="/profesor/editar/:id" element={
                <PrivateRoute requiredRole="PROFESOR">
                  <MaterialForm/>
                </PrivateRoute>
              } />
              <Route path="/profesor/comisiones" element={
                <PrivateRoute requiredRole="PROFESOR">
                  <GestionComisiones/>
                </PrivateRoute>
              } />
              <Route path="/profesor/comision/:id" element={
                <PrivateRoute requiredRole="PROFESOR">
                  <ComisionDetail/>
                </PrivateRoute>
              } />
              <Route path="/profesor/comision/:id/materia/:materiaId" element={
                <PrivateRoute requiredRole="PROFESOR">
                  <ProfesorMateriaDetail/>
                </PrivateRoute>
              } />

              {/* ========== RUTAS ALUMNO ========== */}
              <Route path="/alumno/dashboard" element={
                <PrivateRoute requiredRole="ALUMNO">
                  <AlumnoDashboard/>
                </PrivateRoute>
              } />
              <Route path="/alumno/materiales" element={
                <PrivateRoute requiredRole="ALUMNO">
                  <AlumnoMateriales/>
                </PrivateRoute>
              } />
              <Route path="/alumno/materia/:id" element={
                <PrivateRoute requiredRole="ALUMNO">
                  <AlumnoMateriaDetail/>
                </PrivateRoute>
              } />
              <Route path="/alumno/comision/:id" element={
                <PrivateRoute requiredRole="ALUMNO">
                  <AlumnoComisionDetail/>
                </PrivateRoute>
              } />

              {/* ========== RUTAS COMUNES (todos los roles) ========== */}
              <Route path="/profile" element={
                <PrivateRoute>
                  <ProfilePage/>
                </PrivateRoute>
              } />
              <Route path="/settings" element={
                <PrivateRoute>
                  <SettingsPage/>
                </PrivateRoute>
              } />

              {/* 404 y unauthorized */}
              <Route path="/unauthorized" element={
                <div className="container text-center py-5">
                  <h2>No tienes permiso para acceder a esta página</h2>
                  <p className="text-muted">Contacta al administrador si crees que es un error.</p>
                </div>
              } />
              <Route path="*" element={
                <div className="container text-center py-5">
                  <h2>Página no encontrada</h2>
                  <p className="text-muted">La página que buscas no existe.</p>
                </div>
              } />
            </Routes>   
          </main>
          {!hideFooter && <Footer />}
        </div>
      </AuthProvider>
    </>
  )
}

export default App
