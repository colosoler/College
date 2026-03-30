import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FaStar, FaFolder, FaFolderPlus, FaEdit, FaTrash, FaArrowLeft, FaEllipsisV, FaSearch } from 'react-icons/fa';
import { 
  getFavoritosResumen, 
  getUserFavorites,
  removeFavorito 
} from '../../services/favorito.service';
import { 
  getCarpetas, 
  getCarpetaById,
  createCarpeta, 
  updateCarpeta, 
  deleteCarpeta,
  moverFavorito,
  COLORES_CARPETA
} from '../../services/carpeta-favorito.service';
import MaterialCardAlumno from '../../Components/MaterialCard/MaterialCardAlumno';
import Navbar from '../../Components/Navbar/Navbar';
import Sidebar from '../../Components/Sidebar/SidebarAlumno';
import Spinner from '../../Components/Spinner/Spinner';
import Toast from '../../Components/Toast/Toast';
import '../../styles/custom-theme.css';

const FavoritosPage = () => {
  const navigate = useNavigate();
  const { carpetaId } = useParams();
  
  const [carpetas, setCarpetas] = useState([]);
  const [favoritos, setFavoritos] = useState([]);
  const [selectedCarpeta, setSelectedCarpeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resumen, setResumen] = useState({ totalFavoritos: 0, sinCarpeta: 0 });
  
  // Modals
  const [showCarpetaModal, setShowCarpetaModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showMoverModal, setShowMoverModal] = useState({ show: false, favoritoId: null });
  
  const [carpetaForm, setCarpetaForm] = useState({ nombre: '', color: COLORES_CARPETA[0] });
  const [isEditingCarpeta, setIsEditingCarpeta] = useState(false);
  const [carpetaToDelete, setCarpetaToDelete] = useState(null);
  
  const [toast, setToast] = useState({ show: false, message: '', type: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1 });

  useEffect(() => {
    loadData();
  }, [carpetaId, page, searchQuery]);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Cargar resumen y carpetas siempre
      const [resumenRes, carpetasRes] = await Promise.all([
        getFavoritosResumen(),
        getCarpetas()
      ]);
      
      setResumen(resumenRes);
      setCarpetas(carpetasRes);

      // Cargar favoritos segun la vista actual
      if (carpetaId) {
        const carpetaData = await getCarpetaById(carpetaId);
        setSelectedCarpeta(carpetaData);
        setFavoritos(carpetaData.favoritos || []);
        setPagination({ totalPages: 1, total: carpetaData.favoritos?.length || 0 });
      } else {
        // Vista general: mostrar todos los favoritos
        const favoritosRes = await getUserFavorites(searchQuery, page);
        setFavoritos(favoritosRes.data);
        setPagination({ totalPages: favoritosRes.totalPages, total: favoritosRes.total });
        setSelectedCarpeta(null);
      }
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

  // Carpeta handlers
  const handleOpenCarpetaModal = (carpeta = null) => {
    if (carpeta) {
      setIsEditingCarpeta(true);
      setCarpetaForm({ nombre: carpeta.nombre, color: carpeta.color || COLORES_CARPETA[0] });
      setSelectedCarpeta(carpeta);
    } else {
      setIsEditingCarpeta(false);
      setCarpetaForm({ nombre: '', color: COLORES_CARPETA[0] });
    }
    setShowCarpetaModal(true);
  };

  const handleSaveCarpeta = async (e) => {
    e.preventDefault();
    try {
      if (isEditingCarpeta) {
        await updateCarpeta(selectedCarpeta.id, carpetaForm);
        showToast('Carpeta actualizada', 'success');
      } else {
        await createCarpeta(carpetaForm);
        showToast('Carpeta creada', 'success');
      }
      setShowCarpetaModal(false);
      loadData();
    } catch (error) {
      console.error('Error guardando carpeta:', error);
      showToast(error.response?.data?.error || 'Error al guardar la carpeta', 'danger');
    }
  };

  const handleDeleteCarpeta = async () => {
    try {
      await deleteCarpeta(carpetaToDelete.id);
      showToast('Carpeta eliminada', 'success');
      setShowDeleteModal(false);
      setCarpetaToDelete(null);
      navigate('/alumno/favoritos');
      loadData();
    } catch (error) {
      console.error('Error eliminando carpeta:', error);
      showToast('Error al eliminar la carpeta', 'danger');
    }
  };

  const handleRemoveFavorito = async (materialId) => {
    try {
      await removeFavorito(materialId);
      showToast('Eliminado de favoritos', 'success');
      loadData();
    } catch (error) {
      console.error('Error removiendo favorito:', error);
      showToast('Error al eliminar de favoritos', 'danger');
    }
  };

  const handleMoverFavorito = async (nuevaCarpetaId) => {
    try {
      await moverFavorito(showMoverModal.favoritoId, nuevaCarpetaId);
      showToast('Material movido', 'success');
      setShowMoverModal({ show: false, favoritoId: null });
      loadData();
    } catch (error) {
      console.error('Error moviendo favorito:', error);
      showToast('Error al mover el material', 'danger');
    }
  };

  const handleShare = async (material) => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: material.titulo,
          url: `${window.location.origin}/material/${material.id}`
        });
      } else {
        await navigator.clipboard.writeText(`${window.location.origin}/material/${material.id}`);
        showToast('Enlace copiado', 'success');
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
          <div className="col-md-3 col-lg-2 px-0">
            <Sidebar activeItem="favoritos" />
          </div>

          <main className="col-md-9 col-lg-10 px-4 py-4">
            {/* Header */}
            <div className="d-flex justify-content-between align-items-center mb-4">
              <div className="d-flex align-items-center">
                {carpetaId && (
                  <button 
                    className="btn btn-outline-primary me-3" 
                    onClick={() => navigate('/alumno/favoritos')}
                  >
                    <FaArrowLeft />
                  </button>
                )}
                <div>
                  <h1 className="h3 mb-1 fw-bold text-primary-edu">
                    {selectedCarpeta ? selectedCarpeta.nombre : 'Mis Favoritos'}
                  </h1>
                  <p className="text-muted mb-0">
                    {resumen.totalFavoritos} materiales guardados
                  </p>
                </div>
              </div>
              <button className="btn btn-primary" onClick={() => handleOpenCarpetaModal()}>
                <FaFolderPlus className="me-2" /> Nueva Carpeta
              </button>
            </div>

            {/* Carpetas Grid */}
            {!carpetaId && (
              <div className="mb-4">
                <h6 className="fw-semibold mb-3 text-muted">
                  <FaFolder className="me-2" /> Carpetas
                </h6>
                <div className="row g-3">
                  {/* Sin carpeta */}
                  <div className="col-md-4 col-lg-3">
                    <div 
                      className="card-edu carpeta-card p-3 h-100"
                      style={{ borderLeftColor: '#6C757D' }}
                      onClick={() => setSearchQuery('')}
                    >
                      <div className="d-flex justify-content-between align-items-start">
                        <div>
                          <h6 className="mb-1 fw-semibold">Sin carpeta</h6>
                          <span className="carpeta-count">{resumen.sinCarpeta}</span>
                        </div>
                        <FaFolder size={20} className="text-muted" />
                      </div>
                    </div>
                  </div>

                  {/* Carpetas del usuario */}
                  {carpetas.map(carpeta => (
                    <div key={carpeta.id} className="col-md-4 col-lg-3">
                      <div 
                        className="card-edu carpeta-card p-3 h-100"
                        style={{ borderLeftColor: carpeta.color || COLORES_CARPETA[0] }}
                      >
                        <div className="d-flex justify-content-between align-items-start">
                          <div 
                            className="flex-grow-1 cursor-pointer"
                            onClick={() => navigate(`/alumno/favoritos/${carpeta.id}`)}
                          >
                            <h6 className="mb-1 fw-semibold">{carpeta.nombre}</h6>
                            <span className="carpeta-count">{carpeta._count?.favoritos || 0}</span>
                          </div>
                          <div className="dropdown">
                            <button 
                              className="btn btn-sm btn-link text-muted p-0"
                              data-bs-toggle="dropdown"
                            >
                              <FaEllipsisV />
                            </button>
                            <ul className="dropdown-menu dropdown-menu-end">
                              <li>
                                <button 
                                  className="dropdown-item"
                                  onClick={() => handleOpenCarpetaModal(carpeta)}
                                >
                                  <FaEdit className="me-2" /> Editar
                                </button>
                              </li>
                              <li>
                                <button 
                                  className="dropdown-item text-danger"
                                  onClick={() => { setCarpetaToDelete(carpeta); setShowDeleteModal(true); }}
                                >
                                  <FaTrash className="me-2" /> Eliminar
                                </button>
                              </li>
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Boton agregar carpeta */}
                  <div className="col-md-4 col-lg-3">
                    <div 
                      className="card-edu p-3 h-100 d-flex align-items-center justify-content-center text-muted cursor-pointer border-dashed"
                      onClick={() => handleOpenCarpetaModal()}
                      style={{ minHeight: '80px' }}
                    >
                      <FaFolderPlus className="me-2" /> Nueva carpeta
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Search */}
            {!carpetaId && (
              <div className="card-edu p-3 mb-4">
                <div className="search-bar">
                  <FaSearch className="search-icon" />
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Buscar en favoritos..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
            )}

            {/* Favoritos List */}
            {loading ? (
              <div className="text-center py-5">
                <Spinner />
              </div>
            ) : favoritos.length === 0 ? (
              <div className="empty-state">
                <FaStar className="empty-icon" />
                <h4>No hay favoritos</h4>
                <p>
                  {selectedCarpeta 
                    ? 'Esta carpeta esta vacia. Mueve materiales aqui desde tus favoritos.'
                    : 'Guarda materiales como favoritos para acceder a ellos rapidamente'}
                </p>
              </div>
            ) : (
              <>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="mb-0 fw-semibold">Materiales</h6>
                  <span className="text-muted small">{pagination.total || favoritos.length} materiales</span>
                </div>

                <div className="row g-3">
                  {favoritos.map(item => {
                    const material = item.material || item;
                    return (
                      <div key={item.id || material.id} className="col-md-6 col-lg-4">
                        <MaterialCardAlumno
                          material={material}
                          isFavorite={true}
                          carpeta={item.carpeta}
                          onRemoveFavorito={() => handleRemoveFavorito(material.id)}
                          onMover={() => setShowMoverModal({ show: true, favoritoId: item.id })}
                          onShare={() => handleShare(material)}
                          onView={() => navigate(`/material/${material.id}`)}
                        />
                      </div>
                    );
                  })}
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

      {/* Modal Crear/Editar Carpeta */}
      {showCarpetaModal && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content modal-edu">
              <div className="modal-header">
                <h5 className="modal-title">{isEditingCarpeta ? 'Editar Carpeta' : 'Nueva Carpeta'}</h5>
                <button type="button" className="btn-close" onClick={() => setShowCarpetaModal(false)}></button>
              </div>
              <form onSubmit={handleSaveCarpeta}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label form-label-edu">Nombre</label>
                    <input
                      type="text"
                      className="form-control form-control-edu"
                      value={carpetaForm.nombre}
                      onChange={(e) => setCarpetaForm({ ...carpetaForm, nombre: e.target.value })}
                      placeholder="Ej: Parciales, Resumenes, etc."
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label form-label-edu">Color</label>
                    <div className="d-flex gap-2 flex-wrap">
                      {COLORES_CARPETA.map(color => (
                        <button
                          key={color}
                          type="button"
                          className={`btn rounded-circle p-0 ${carpetaForm.color === color ? 'ring-2' : ''}`}
                          style={{ 
                            width: '32px', 
                            height: '32px', 
                            backgroundColor: color,
                            border: carpetaForm.color === color ? '3px solid #1A2E19' : 'none'
                          }}
                          onClick={() => setCarpetaForm({ ...carpetaForm, color })}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowCarpetaModal(false)}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {isEditingCarpeta ? 'Guardar' : 'Crear Carpeta'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal Eliminar Carpeta */}
      {showDeleteModal && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header bg-danger text-white">
                <h5 className="modal-title">Eliminar Carpeta</h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setShowDeleteModal(false)}></button>
              </div>
              <div className="modal-body">
                <p>¿Estas seguro de que deseas eliminar la carpeta <strong>{carpetaToDelete?.nombre}</strong>?</p>
                <p className="text-muted small mb-0">
                  Los materiales guardados en esta carpeta se moveran a "Sin carpeta".
                </p>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setShowDeleteModal(false)}>
                  Cancelar
                </button>
                <button type="button" className="btn btn-danger" onClick={handleDeleteCarpeta}>
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Mover a Carpeta */}
      {showMoverModal.show && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content modal-edu">
              <div className="modal-header">
                <h5 className="modal-title">Mover a carpeta</h5>
                <button type="button" className="btn-close" onClick={() => setShowMoverModal({ show: false, favoritoId: null })}></button>
              </div>
              <div className="modal-body">
                <div className="list-group">
                  <button 
                    className="list-group-item list-group-item-action d-flex align-items-center"
                    onClick={() => handleMoverFavorito(null)}
                  >
                    <FaFolder className="me-2 text-muted" /> Sin carpeta
                  </button>
                  {carpetas.map(carpeta => (
                    <button 
                      key={carpeta.id}
                      className="list-group-item list-group-item-action d-flex align-items-center"
                      onClick={() => handleMoverFavorito(carpeta.id)}
                    >
                      <FaFolder className="me-2" style={{ color: carpeta.color }} />
                      {carpeta.nombre}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast.show && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast({ show: false })} />
      )}
    </div>
  );
};

export default FavoritosPage;
