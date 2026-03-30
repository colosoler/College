import React, { useState, useEffect } from 'react';
import { FaFolder, FaStar, FaFolderPlus } from 'react-icons/fa';
import { addFavorito } from '../../services/favorito.service';
import { getCarpetas, createCarpeta, COLORES_CARPETA } from '../../services/carpeta-favorito.service';
import '../../styles/custom-theme.css';

const AddFavoritoModal = ({ show, materialId, onClose, onSuccess }) => {
  const [carpetas, setCarpetas] = useState([]);
  const [selectedCarpeta, setSelectedCarpeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showNewCarpeta, setShowNewCarpeta] = useState(false);
  const [newCarpetaName, setNewCarpetaName] = useState('');
  const [newCarpetaColor, setNewCarpetaColor] = useState(COLORES_CARPETA[0]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (show) {
      loadCarpetas();
      setSelectedCarpeta(null);
      setShowNewCarpeta(false);
      setNewCarpetaName('');
      setError('');
    }
  }, [show]);

  const loadCarpetas = async () => {
    try {
      const data = await getCarpetas();
      setCarpetas(data);
    } catch (err) {
      console.error('Error cargando carpetas:', err);
    }
  };

  const handleAddFavorito = async () => {
    try {
      setLoading(true);
      setError('');
      await addFavorito(materialId, selectedCarpeta);
      onSuccess();
    } catch (err) {
      console.error('Error agregando favorito:', err);
      setError(err.response?.data?.error || 'Error al agregar a favoritos');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCarpeta = async (e) => {
    e.preventDefault();
    if (!newCarpetaName.trim()) return;

    try {
      setLoading(true);
      const newCarpeta = await createCarpeta({ 
        nombre: newCarpetaName, 
        color: newCarpetaColor 
      });
      setSelectedCarpeta(newCarpeta.id);
      await loadCarpetas();
      setShowNewCarpeta(false);
      setNewCarpetaName('');
    } catch (err) {
      console.error('Error creando carpeta:', err);
      setError(err.response?.data?.error || 'Error al crear la carpeta');
    } finally {
      setLoading(false);
    }
  };

  if (!show) return null;

  return (
    <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content modal-edu">
          <div className="modal-header">
            <h5 className="modal-title">
              <FaStar className="me-2 text-warning" />
              Agregar a Favoritos
            </h5>
            <button 
              type="button" 
              className="btn-close" 
              onClick={onClose}
              disabled={loading}
            ></button>
          </div>
          
          <div className="modal-body">
            {error && (
              <div className="alert alert-danger py-2 mb-3">{error}</div>
            )}

            <p className="text-muted mb-3">
              Selecciona una carpeta donde guardar este material:
            </p>

            {/* Lista de carpetas */}
            <div className="list-group mb-3">
              {/* Sin carpeta */}
              <button 
                type="button"
                className={`list-group-item list-group-item-action d-flex align-items-center ${selectedCarpeta === null ? 'active' : ''}`}
                onClick={() => setSelectedCarpeta(null)}
              >
                <FaFolder className="me-2 text-muted" />
                <span className="flex-grow-1">Sin carpeta</span>
                {selectedCarpeta === null && <span className="badge bg-primary">Seleccionada</span>}
              </button>

              {/* Carpetas existentes */}
              {carpetas.map(carpeta => (
                <button 
                  key={carpeta.id}
                  type="button"
                  className={`list-group-item list-group-item-action d-flex align-items-center ${selectedCarpeta === carpeta.id ? 'active' : ''}`}
                  onClick={() => setSelectedCarpeta(carpeta.id)}
                >
                  <FaFolder className="me-2" style={{ color: carpeta.color || COLORES_CARPETA[0] }} />
                  <span className="flex-grow-1">{carpeta.nombre}</span>
                  <span className="badge bg-secondary">{carpeta._count?.favoritos || 0}</span>
                </button>
              ))}
            </div>

            {/* Crear nueva carpeta */}
            {showNewCarpeta ? (
              <form onSubmit={handleCreateCarpeta} className="card p-3 bg-light">
                <div className="mb-2">
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Nombre de la carpeta"
                    value={newCarpetaName}
                    onChange={(e) => setNewCarpetaName(e.target.value)}
                    autoFocus
                    required
                  />
                </div>
                <div className="mb-2">
                  <div className="d-flex gap-1">
                    {COLORES_CARPETA.map(color => (
                      <button
                        key={color}
                        type="button"
                        className="btn p-0 rounded-circle"
                        style={{ 
                          width: '24px', 
                          height: '24px', 
                          backgroundColor: color,
                          border: newCarpetaColor === color ? '2px solid #1A2E19' : 'none'
                        }}
                        onClick={() => setNewCarpetaColor(color)}
                      />
                    ))}
                  </div>
                </div>
                <div className="d-flex gap-2">
                  <button 
                    type="button" 
                    className="btn btn-sm btn-outline-secondary flex-grow-1"
                    onClick={() => setShowNewCarpeta(false)}
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit" 
                    className="btn btn-sm btn-primary flex-grow-1"
                    disabled={loading || !newCarpetaName.trim()}
                  >
                    Crear
                  </button>
                </div>
              </form>
            ) : (
              <button 
                type="button"
                className="btn btn-outline-primary btn-sm w-100"
                onClick={() => setShowNewCarpeta(true)}
              >
                <FaFolderPlus className="me-2" />
                Crear nueva carpeta
              </button>
            )}
          </div>

          <div className="modal-footer">
            <button 
              type="button" 
              className="btn btn-outline-secondary" 
              onClick={onClose}
              disabled={loading}
            >
              Cancelar
            </button>
            <button 
              type="button" 
              className="btn btn-primary"
              onClick={handleAddFavorito}
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2"></span>
                  Guardando...
                </>
              ) : (
                <>
                  <FaStar className="me-2" />
                  Guardar en Favoritos
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddFavoritoModal;
