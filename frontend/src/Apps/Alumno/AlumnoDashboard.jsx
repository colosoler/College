import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaBook, FaStar, FaSearch, FaFilter, FaFolder, FaShare, FaDownload } from 'react-icons/fa';
import { getMaterialesForAlumno } from '../../services/material.service';
import { getComisionesAlumno } from '../../services/comision.service';
import { getFavoritosResumen } from '../../services/favorito.service';
import MaterialCardAlumno from '../../Components/MaterialCard/MaterialCardAlumno';
import Navbar from '../../Components/Navbar/Navbar';
import Sidebar from '../../Components/Sidebar/SidebarAlumno';
import Spinner from '../../Components/Spinner/Spinner';
import Toast from '../../Components/Toast/Toast';
import AddFavoritoModal from '../../Components/Modals/AddFavoritoModal';
import '../../styles/custom-theme.css';

const AlumnoDashboard = () => {
  const navigate = useNavigate();
  const [materiales, setMateriales] = useState([]);
  const [comisiones, setComisiones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalMateriales: 0, totalFavoritos: 0 });
  const [filters, setFilters] = useState({ comisionId: '', tipo: '', query: '' });
  const [toast, setToast] = useState({ show: false, message: '', type: '' });
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1 });
  const [favoritoModal, setFavoritoModal] = useState({ show: false, materialId: null });

  useEffect(() => {
    loadData();
  }, [filters, page]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [materialesRes, comisionesRes, favoritosRes] = await Promise.all([
        getMaterialesForAlumno(filters, page),
        getComisionesAlumno(),
        getFavoritosResumen()
      ]);

      setMateriales(materialesRes.data);
      setPagination({ totalPages: materialesRes.totalPages, total: materialesRes.total });
      setComisiones(comisionesRes.data);
      setStats({
        totalMateriales: materialesRes.total,
        totalFavoritos: favoritosRes.totalFavoritos
      });
    } catch (error) {
      console.error('Error cargando datos:', error);
      showToast('Error al cargar los datos', 'danger');
    } finally {
      setLoading(false);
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

  const handleAddFavorito = (materialId) => {
    setFavoritoModal({ show: true, materialId });
  };

  const handleFavoritoAdded = () => {
    setFavoritoModal({ show: false, materialId: null });
    showToast('Material agregado a favoritos', 'success');
    loadData();
  };

  const handleShare = async (material) => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: material.titulo,
          text: `Material: ${material.titulo}`,
          url: `${window.location.origin}/material/${material.id}`
        });
      } else {
        // Fallback: copiar al portapapeles
        await navigator.clipboard.writeText(`${window.location.origin}/material/${material.id}`);
        showToast('Enlace copiado al portapapeles', 'success');
      }
    } catch (error) {
      console.error('Error compartiendo:', error);
    }
  };

  return (
    <div className="min-vh-100 bg-background">
      <Navbar userRole="ALUMNO" />
      
      <div className="container-fluid">
        <div className="row">
          {/* Sidebar */}
          <div className="col-md-3 col-lg-2 px-0">
            <Sidebar activeItem="materiales" comisiones={comisiones} />
          </div>

          {/* Main Content */}
          <main className="col-md-9 col-lg-10 px-4 py-4">
            {/* Header */}
            <div className="mb-4">
              <h1 className="h3 mb-1 fw-bold text-primary-edu">Mis Materiales</h1>
              <p className="text-muted mb-0">Explora los materiales de tus comisiones</p>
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
                      <p className="text-muted mb-0 small">Materiales Disponibles</p>
                      <h3 className="mb-0 fw-bold">{stats.totalMateriales}</h3>
                    </div>
                  </div>
                </div>
              </div>
              <div className="col-md-4">
                <div className="card-edu p-4">
                  <div className="d-flex align-items-center">
                    <div className="rounded-circle bg-secondary-edu bg-opacity-10 p-3 me-3">
                      <FaStar className="text-secondary-edu" size={24} />
                    </div>
                    <div>
                      <p className="text-muted mb-0 small">Mis Favoritos</p>
                      <h3 className="mb-0 fw-bold">{stats.totalFavoritos}</h3>
                    </div>
                  </div>
                </div>
              </div>
              <div className="col-md-4">
                <div className="card-edu p-4">
                  <div className="d-flex align-items-center">
                    <div className="rounded-circle bg-accent bg-opacity-10 p-3 me-3">
                      <FaFolder className="text-accent" size={24} />
                    </div>
                    <div>
                      <p className="text-muted mb-0 small">Comisiones Inscriptas</p>
                      <h3 className="mb-0 fw-bold">{comisiones.length}</h3>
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
                      <option key={c.id} value={c.id}>
                        {c.materia?.nombre} - {c.nombre}
                      </option>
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
                    <option value="PARCIAL">Parciales</option>
                    <option value="FINAL">Finales</option>
                    <option value="PRACTICA">Practicas</option>
                    <option value="APUNTE">Apuntes</option>
                    <option value="RESUMEN">Resumenes</option>
                    <option value="GUIA">Guias</option>
                    <option value="VIDEO">Videos</option>
                    <option value="OTRO">Otros</option>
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
              <h5 className="mb-0 fw-semibold">Materiales</h5>
              <span className="text-muted small">{pagination.total || 0} resultados</span>
            </div>

            {loading ? (
              <div className="text-center py-5">
                <Spinner />
              </div>
            ) : materiales.length === 0 ? (
              <div className="empty-state">
                <FaBook className="empty-icon" />
                <h4>No hay materiales disponibles</h4>
                <p>
                  {comisiones.length === 0 
                    ? 'Inscribite a una comision para ver los materiales de tus profesores'
                    : 'Tus profesores aun no han subido materiales'}
                </p>
                {comisiones.length === 0 && (
                  <Link to="/alumno/inscribirse" className="btn btn-primary">
                    Inscribirme a una Comision
                  </Link>
                )}
              </div>
            ) : (
              <>
                <div className="row g-3">
                  {materiales.map(material => (
                    <div key={material.id} className="col-md-6 col-lg-4">
                      <MaterialCardAlumno
                        material={material}
                        onAddFavorito={() => handleAddFavorito(material.id)}
                        onShare={() => handleShare(material)}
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
                      {[...Array(Math.min(pagination.totalPages, 5))].map((_, i) => (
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

      {/* Modal para agregar a favoritos */}
      <AddFavoritoModal
        show={favoritoModal.show}
        materialId={favoritoModal.materialId}
        onClose={() => setFavoritoModal({ show: false, materialId: null })}
        onSuccess={handleFavoritoAdded}
      />

      {/* Toast */}
      {toast.show && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast({ show: false })} />
      )}
    </div>
  );
};

export default AlumnoDashboard;
