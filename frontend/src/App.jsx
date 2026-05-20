import './App.css'
import { Suspense, lazy } from 'react'
import { Routes, Route, useLocation, Navigate } from 'react-router-dom'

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

const lazyPage = (loader, exportName) =>
  lazy(() => loader().then((module) => ({ default: module.default || module[exportName] })));

const LoginPage = lazyPage(() => import('./Apps/LoginPage'), 'LoginPage');
const ProfesorDashboard = lazyPage(() => import('./Apps/Profesor/ProfesorDashboard'), 'ProfesorDashboard');
const GestionComisiones = lazyPage(() => import('./Apps/Profesor/GestionComisiones'), 'GestionComisiones');
const MaterialForm = lazyPage(() => import('./Apps/Profesor/MaterialForm'), 'MaterialForm');
const ActividadForm = lazyPage(() => import('./Apps/Profesor/ActividadForm'), 'ActividadForm');
const ProfesorActividadDetail = lazyPage(() => import('./Apps/Profesor/ProfesorActividadDetail'), 'ProfesorActividadDetail');
const ProfesorMateriales = lazyPage(() => import('./Apps/Profesor/ProfesorMateriales'), 'ProfesorMateriales');
const ComisionDetail = lazyPage(() => import('./Apps/Profesor/ComisionDetail'), 'ComisionDetail');
const ProfesorMateriaDetail = lazyPage(() => import('./Apps/Profesor/ProfesorMateriaDetail'), 'ProfesorMateriaDetail');
const AlumnoDashboard = lazyPage(() => import('./Apps/Alumno/AlumnoDashboard'), 'AlumnoDashboard');
const AlumnoMateriales = lazyPage(() => import('./Apps/Alumno/AlumnoMateriales'), 'AlumnoMateriales');
const AlumnoComisionDetail = lazyPage(() => import('./Apps/Alumno/AlumnoComisionDetail'), 'AlumnoComisionDetail');
const AlumnoMateriaDetail = lazyPage(() => import('./Apps/Alumno/AlumnoMateriaDetail'), 'AlumnoMateriaDetail');
const AlumnoActividadDetail = lazyPage(() => import('./Apps/Alumno/AlumnoActividadDetail'), 'AlumnoActividadDetail');
const AdminDashboard = lazyPage(() => import('./Apps/Admin/AdminDashboard'), 'AdminDashboard');
const AdminMaterias = lazyPage(() => import('./Apps/Admin/AdminMaterias'), 'AdminMaterias');
const AdminComisiones = lazyPage(() => import('./Apps/Admin/AdminComisiones'), 'AdminComisiones');
const AdminMateriales = lazyPage(() => import('./Apps/Admin/AdminMateriales'), 'AdminMateriales');
const ProfilePage = lazyPage(() => import('./Apps/ProfilePage'), 'ProfilePage');
const SettingsPage = lazyPage(() => import('./Apps/SettingsPage'), 'SettingsPage');
const MaterialDetail = lazyPage(() => import('./Apps/MaterialDetail'), 'MaterialDetail');

function PageFallback() {
  return (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '55vh' }}>
      <div className="spinner-border text-success">
        <span className="visually-hidden">Cargando...</span>
      </div>
    </div>
  );
}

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
            <Suspense fallback={<PageFallback />}>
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
              <Route path="/admin/materias/listado" element={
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
              <Route path="/admin/comisiones/listado" element={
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
              <Route path="/profesor/comision/:id/materia/:materiaId/actividades/nueva" element={
                <PrivateRoute requiredRole="PROFESOR">
                  <ActividadForm/>
                </PrivateRoute>
              } />
              <Route path="/profesor/actividades/:id" element={
                <PrivateRoute requiredRole="PROFESOR">
                  <ProfesorActividadDetail/>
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
              <Route path="/alumno/actividades/:id" element={
                <PrivateRoute requiredRole="ALUMNO">
                  <AlumnoActividadDetail/>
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
              <Route path="/materiales/:id" element={
                <PrivateRoute>
                  <MaterialDetail/>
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
            </Suspense>
          </main>
          {!hideFooter && <Footer />}
        </div>
      </AuthProvider>
    </>
  )
}

export default App
