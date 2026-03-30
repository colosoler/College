import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaBook, FaUsers, FaPlus, FaEdit, FaTrash, FaEye, FaSearch, FaFilter } from 'react-icons/fa';
import { getMaterialesByProfesor, deleteMaterial } from '../../services/material.service';
import { getComisionesProfesor } from '../../services/comision.service';
import MaterialCard from '../../Components/MaterialCard/MaterialCard';
import Navbar from '../../Components/Navbar/Navbar';
import Sidebar from '../../Components/Sidebar/SidebarProfesor';
import Spinner from '../../Components/Spinner/Spinner';
import ConfirmModal from '../../Components/Modals/ConfirmModal';
import Toast from '../../Components/Toast/Toast';
import '../../styles/custom-theme.css';

const ProfesorDashboard = () => {
  const navigate = useNavigate();
  const [materiales, setMateriales] = useState([]);
  const [comisiones, setComisiones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalMateriales: 0, totalComisiones: 0, totalAlumnos: 0 });
  const [filters, setFilters] = useState({ comisionId: '', tipo: '', query: '' });
  const [deleteModal, setDeleteModal] = useState({ show: false, materialId: null });
  const [toast, setToast] = useState({ show: false, message: '', type: '' });
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1 });

  useEffect(() => {
    loadData();
  }, [filters, page]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [materialesRes, comisionesRes] = await Promise.all([
        getMaterialesByProfesor(filters, page),
        getComisionesProfesor()
      ]);

      setMateriales(materialesRes.data);
      setPagination({ totalPages: materialesRes.totalPages, total: materialesRes.total });
      setComisiones(comisionesRes.data);
      
      // Calcular estadisticas
      const totalAlumnos = comisionesRes.data.reduce((acc, c) => acc + (c._count?.alumnos || 0), 0);
      setStats({
        totalMateriales: materialesRes.total,
        totalComisiones: comisionesRes.total,
        totalAlumnos
      });
    } catch (error) {
      console.error('Error cargando datos:', error);
      showToast('Error al cargar los datos', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteMaterial = async () => {
    try {
      await deleteMaterial(deleteModal.materialId);
      setDeleteModal({ show: false, materialId: null });
      showToast('Material eliminado correctamente', 'success');
      loadData();
    } catch (error) {
      console.error('Error eliminando material:', error);
      showToast('Error al eliminar el material', 'danger');
    }
  };

  const showToast = (message, type) => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: '' }), 3000);
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPage(1);
  };

  return (
    <div className="min-vh-100 bg-background">
      <Navbar userRole="PROFESOR" />
      
      <div className="container-fluid">
        <div className="row">
          {/* Sidebar */}
          <div className="col-md-3 col-lg-2 px-0">
            <Sidebar activeItem="dashboard" />
          </div>

          {/* Main Content */}
          <main className="col-md-9 col-lg-10 px-4 py-4">
            {/* Header */}
            <div className="d-flex justify-content-between align-items-center mb-4">
              <div>
                <h1 className="h3 mb-1 fw-bold text-primary-edu">Panel del Profesor</h1>
                <p className="text-muted mb-0">Gestiona tus materiales y comisiones</p>
              </div>
              <Link to="/profesor/material/nuevo" className="btn btn-primary">
                <FaPlus className="me-2" /> Subir Material
              </Link>
            </div>

            {/* Stats Cards */}
            <div className="row g-3 mb-4">
              <div className="col-md-4">
                <div className="card-edu p-4">
                  <div className="d-flex align-items-center">
                    <div className="rounded-circle bg-primary-edu bg-opacity-10 p-3 me-3">
                      <FaBook className="text-primary-edu" size={24} />
                    </div>
                    <div>
                      <p className="text-muted mb-0 small">Materiales</p>
                      <h3 className="mb-0 fw-bold">{stats.totalMateriales}</h3>
                    </div>
                  </div>
                </div>
              </div>
              <div className="col-md-4">
                <div className="card-edu p-4">
                  <div className="d-flex align-items-center">
                    <div className="rounded-circle bg-secondary-edu bg-opacity-10 p-3 me-3">
                      <FaUsers className="text-secondary-edu" size={24} />
                    </div>
                    <div>
                      <p className="text-muted mb-0 small">Comisiones</p>
                      <h3 className="mb-0 fw-bold">{stats.totalComisiones}</h3>
                    </div>
                  </div>
                </div>
              </div>
              <div className="col-md-4">
                <div className="card-edu p-4">
                  <div className="d-flex align-items-center">
                    <div className="rounded-circle bg-accent bg-opacity-10 p-3 me-3">
                      <FaUsers className="text-accent" size={24} />
                    </div>
                    <div>
                      <p className="text-muted mb-0 small">Alumnos Totales</p>
                      <h3 className="mb-0 fw-bold">{stats.totalAlumnos}</h3>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Filters */}
            <div className="card-edu p-3 mb-4">
              <div className="row g-3 align-items-center">
                <div className="col-md-4">
                  <div className="search-bar">
                    <FaSearch className="search-icon" />
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Buscar materiales..."
                      value={filters.query}
                      onChange={(e) => handleFilterChange('query', e.target.value)}
                    />
                  </div>
                </div>
                <div className="col-md-3">
                  <select
                    className="form-select form-control-edu"
                    value={filters.comisionId}
                    onChange={(e) => handleFilterChange('comisionId', e.target.value)}
                  >
                    <option value="">Todas las comisiones</option>
                    {comisiones.map(c => (
                      <option key={c.id} value={c.id}>{c.nombre} ({c.codigo})</option>
                    ))}
                  </select>
                </div>
                <div className="col-md-3">
                  <select
                    className="form-select form-control-edu"
                    value={filters.tipo}
                    onChange={(e) => handleFilterChange('tipo', e.target.value)}
                  >
                    <option value="">Todos los tipos</option>
                    <option value="PARCIAL">Parcial</option>
                    <option value="PARCIAL_RESUELTO">Parcial Resuelto</option>
                    <option value="FINAL">Final</option>
                    <option value="FINAL_RESUELTO">Final Resuelto</option>
                    <option value="PRACTICA">Practica</option>
                    <option value="PRACTICA_RESUELTA">Practica Resuelta</option>
                    <option value="APUNTE">Apunte</option>
                    <option value="RESUMEN">Resumen</option>
                    <option value="GUIA">Guia</option>
                    <option value="VIDEO">Video</option>
                    <option value="PRESENTACION">Presentacion</option>
                    <option value="OTRO">Otro</option>
                  </select>
                </div>
                <div className="col-md-2">
                  <button 
                    className="btn btn-outline-primary w-100"
                    onClick={() => setFilters({ comisionId: '', tipo: '', query: '' })}
                  >
                    Limpiar
                  </button>
                </div>
              </div>
            </div>

            {/* Materials List */}
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="mb-0 fw-semibold">Mis Materiales</h5>
              <span className="text-muted small">{pagination.total || 0} materiales</span>
            </div>

            {loading ? (
              <div className="text-center py-5">
                <Spinner />
              </div>
            ) : materiales.length === 0 ? (
              <div className="empty-state">
                <FaBook className="empty-icon" />
                <h4>No hay materiales</h4>
                <p>Comienza subiendo tu primer material para tus alumnos</p>
                <Link to="/profesor/material/nuevo" className="btn btn-primary">
                  <FaPlus className="me-2" /> Subir Material
                </Link>
              </div>
            ) : (
              <>
                <div className="row g-3">
                  {materiales.map(material => (
                    <div key={material.id} className="col-md-6 col-lg-4">
                      <MaterialCard
                        material={material}
                        isProfesor={true}
                        onEdit={() => navigate(`/profesor/material/editar/${material.id}`)}
                        onDelete={() => setDeleteModal({ show: true, materialId: material.id })}
                        onView={() => navigate(`/material/${material.id}`)}
                      />
                    </div>
                  ))}
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <nav className="mt-4">
                    <ul className="pagination justify-content-center">
                      <li className={`page-item ${page === 1 ? 'disabled' : ''}`}>
                        <button className="page-link" onClick={() => setPage(p => p - 1)}>Anterior</button>
                      </li>
                      {[...Array(pagination.totalPages)].map((_, i) => (
                        <li key={i} className={`page-item ${page === i + 1 ? 'active' : ''}`}>
                          <button className="page-link" onClick={() => setPage(i + 1)}>{i + 1}</button>
                        </li>
                      ))}
                      <li className={`page-item ${page === pagination.totalPages ? 'disabled' : ''}`}>
                        <button className="page-link" onClick={() => setPage(p => p + 1)}>Siguiente</button>
                      </li>
                    </ul>
                  </nav>
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        show={deleteModal.show}
        title="Eliminar Material"
        message="¿Estas seguro de que deseas eliminar este material? Esta accion no se puede deshacer."
        confirmText="Eliminar"
        confirmVariant="danger"
        onConfirm={handleDeleteMaterial}
        onCancel={() => setDeleteModal({ show: false, materialId: null })}
      />

      {/* Toast */}
      {toast.show && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast({ show: false })} />
      )}
    </div>
  );
};

export default ProfesorDashboard;
