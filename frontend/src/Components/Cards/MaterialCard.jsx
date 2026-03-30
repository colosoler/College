import React, { useState } from 'react';
import { Card, Button, Badge, Dropdown } from 'react-bootstrap';
import { 
  FaBookmark, 
  FaRegBookmark, 
  FaShare, 
  FaDownload, 
  FaEye,
  FaEdit,
  FaTrash,
  FaEllipsisV,
  FaFilePdf,
  FaFileWord,
  FaFileExcel,
  FaFilePowerpoint,
  FaFileImage,
  FaFileVideo,
  FaFileAlt,
  FaLink
} from 'react-icons/fa';

const MaterialCard = ({ 
  material, 
  userRole, 
  isFavorito = false,
  onAddFavorito,
  onRemoveFavorito,
  onEdit,
  onDelete,
  onShare,
  onView
}) => {
  const [isHovered, setIsHovered] = useState(false);

  // Obtener icono según tipo de archivo
  const getFileIcon = (tipo) => {
    const iconMap = {
      'PDF': FaFilePdf,
      'DOCUMENTO': FaFileWord,
      'EXCEL': FaFileExcel,
      'PRESENTACION': FaFilePowerpoint,
      'IMAGEN': FaFileImage,
      'VIDEO': FaFileVideo,
      'ENLACE': FaLink,
    };
    return iconMap[tipo] || FaFileAlt;
  };

  // Obtener color del badge según tipo
  const getTipoColor = (tipo) => {
    const colorMap = {
      'PDF': 'danger',
      'DOCUMENTO': 'primary',
      'EXCEL': 'success',
      'PRESENTACION': 'warning',
      'IMAGEN': 'info',
      'VIDEO': 'secondary',
      'ENLACE': 'dark',
    };
    return colorMap[tipo] || 'secondary';
  };

  // Formatear fecha
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-AR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const FileIcon = getFileIcon(material.tipo);
  const isProfesor = userRole === 'PROFESOR';

  const handleFavoritoClick = () => {
    if (isFavorito) {
      onRemoveFavorito && onRemoveFavorito(material.id);
    } else {
      onAddFavorito && onAddFavorito(material);
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: material.titulo,
      text: material.descripcion,
      url: material.url || window.location.href
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        // Usuario canceló o error
        console.log('Error sharing:', err);
      }
    } else {
      // Fallback: copiar al portapapeles
      navigator.clipboard.writeText(material.url || window.location.href);
      onShare && onShare(material);
    }
  };

  return (
    <Card 
      className={`material-card h-100 ${isHovered ? 'shadow-lg' : 'shadow-sm'}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{ 
        transition: 'all 0.3s ease',
        border: isHovered ? '1px solid var(--primary-color)' : '1px solid #e0e0e0'
      }}
    >
      {/* Header con icono y tipo */}
      <div 
        className="card-header-icon d-flex align-items-center justify-content-between p-3"
        style={{ 
          backgroundColor: 'var(--bg-light)',
          borderBottom: '1px solid var(--border-color)'
        }}
      >
        <div className="d-flex align-items-center gap-2">
          <div 
            className="icon-container d-flex align-items-center justify-content-center rounded"
            style={{ 
              width: '48px', 
              height: '48px', 
              backgroundColor: 'var(--primary-light)',
              color: 'var(--primary-color)'
            }}
          >
            <FileIcon size={24} />
          </div>
          <Badge bg={getTipoColor(material.tipo)} className="text-uppercase">
            {material.tipo}
          </Badge>
        </div>

        {/* Menú de acciones para profesor */}
        {isProfesor && (
          <Dropdown align="end">
            <Dropdown.Toggle 
              variant="link" 
              className="p-0 text-muted"
              style={{ boxShadow: 'none' }}
            >
              <FaEllipsisV />
            </Dropdown.Toggle>
            <Dropdown.Menu>
              <Dropdown.Item onClick={() => onEdit && onEdit(material)}>
                <FaEdit className="me-2" /> Editar
              </Dropdown.Item>
              <Dropdown.Divider />
              <Dropdown.Item 
                onClick={() => onDelete && onDelete(material.id)}
                className="text-danger"
              >
                <FaTrash className="me-2" /> Eliminar
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>
        )}
      </div>

      <Card.Body className="d-flex flex-column">
        {/* Materia y comisión */}
        <div className="mb-2">
          <small className="text-muted d-block">
            {material.materia} - {material.comision?.nombre || 'General'}
          </small>
        </div>

        {/* Título */}
        <Card.Title 
          className="h6 mb-2"
          style={{ 
            color: 'var(--text-primary)',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden'
          }}
        >
          {material.titulo}
        </Card.Title>

        {/* Descripción */}
        <Card.Text 
          className="text-muted small flex-grow-1"
          style={{
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden'
          }}
        >
          {material.descripcion}
        </Card.Text>

        {/* Autor y fecha */}
        <div className="d-flex justify-content-between align-items-center mb-3 mt-auto">
          <small className="text-muted">
            <strong>Prof.</strong> {material.autor?.nombre || material.autorNombre}
          </small>
          <small className="text-muted">
            {formatDate(material.fechaSubida || material.createdAt)}
          </small>
        </div>

        {/* Acciones */}
        <div className="d-flex gap-2 flex-wrap">
          {/* Ver/Descargar */}
          <Button 
            variant="outline-primary" 
            size="sm"
            className="flex-grow-1"
            onClick={() => onView && onView(material)}
          >
            {material.tipo === 'ENLACE' ? (
              <>
                <FaLink className="me-1" /> Abrir
              </>
            ) : (
              <>
                <FaEye className="me-1" /> Ver
              </>
            )}
          </Button>

          {/* Descargar (si no es enlace) */}
          {material.tipo !== 'ENLACE' && material.url && (
            <Button 
              variant="outline-secondary" 
              size="sm"
              as="a"
              href={material.url}
              download
            >
              <FaDownload />
            </Button>
          )}

          {/* Compartir */}
          <Button 
            variant="outline-secondary" 
            size="sm"
            onClick={handleShare}
          >
            <FaShare />
          </Button>

          {/* Favorito (solo para alumnos) */}
          {!isProfesor && (
            <Button 
              variant={isFavorito ? "warning" : "outline-warning"}
              size="sm"
              onClick={handleFavoritoClick}
              title={isFavorito ? "Quitar de favoritos" : "Agregar a favoritos"}
            >
              {isFavorito ? <FaBookmark /> : <FaRegBookmark />}
            </Button>
          )}
        </div>
      </Card.Body>
    </Card>
  );
};

export default MaterialCard;
