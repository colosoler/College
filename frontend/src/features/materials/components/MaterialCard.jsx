import {
  formatMaterialDate,
  getMaterialComisionName,
  getMaterialMateriaName,
  getMaterialProfessorName,
  getMaterialTitle,
  getMaterialTypeBadgeClass,
  getMaterialTypeLabel,
} from '../utils/materialFormatters';
import { MaterialActions } from './MaterialActions';

export function MaterialCard({
  material,
  mode = 'student',
  showMateria = true,
  showProfesor = false,
  showComision = false,
  onShare,
  onEdit,
  onDelete,
}) {
  return (
    <div className="card-edu material-card h-100">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-start mb-2 gap-2">
          <span className={`badge-tipo ${getMaterialTypeBadgeClass(material.tipo)}`}>
            {getMaterialTypeLabel(material.tipo)}
          </span>
          <small className="text-muted text-nowrap">
            {formatMaterialDate(material.fecha || material.createdAt)}
          </small>
        </div>

        <h6 className="material-title">{getMaterialTitle(material)}</h6>

        {material.descripcion && (
          <p
            className="text-muted small mb-2"
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
            }}
          >
            {material.descripcion}
          </p>
        )}

        {showMateria && (
          <p className="small text-muted mb-1">
            <i className="bi bi-book me-1" />{getMaterialMateriaName(material)}
          </p>
        )}
        {showComision && (
          <p className="small text-muted mb-1">
            <i className="bi bi-people me-1" />{getMaterialComisionName(material)}
          </p>
        )}
        {showProfesor && (
          <p className="small text-muted mb-0">
            <i className="bi bi-person me-1" />{getMaterialProfessorName(material)}
          </p>
        )}
      </div>

      <MaterialActions
        material={material}
        mode={mode}
        onShare={onShare}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    </div>
  );
}
