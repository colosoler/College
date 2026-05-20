import { Link } from 'react-router-dom';

export function MaterialActions({
  material,
  mode = 'student',
  variant = 'card',
  onShare,
  onEdit,
  onDelete,
}) {
  const hasFile = Boolean(material?.archivo);

  if (variant === 'table') {
    return (
      <div className="d-flex gap-2 justify-content-end">
        {hasFile ? (
          <Link to={`/materiales/${material.id}`} className="mini-btn">
            Ver
          </Link>
        ) : (
          <span className="chip chip-gray">Sin archivo</span>
        )}
        {mode === 'admin' && (
          <button type="button" className="mini-btn mini-btn-danger" onClick={() => onDelete?.(material)}>
            Eliminar
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="card-footer bg-transparent border-top d-flex gap-2 flex-wrap">
      {hasFile && (
        <Link
          to={`/materiales/${material.id}`}
          className={`btn btn-sm ${mode === 'student' ? 'btn-primary flex-grow-1' : 'btn-outline-primary'}`}
        >
          <i className="bi bi-eye me-1" />Ver
        </Link>
      )}

      {mode === 'student' && (
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary"
          onClick={() => onShare?.(material)}
          title="Compartir"
        >
          <i className="bi bi-share" />
        </button>
      )}

      {mode === 'teacher' && (
        <>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => onEdit?.(material)}>
            <i className="bi bi-pencil me-1" />Editar
          </button>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => onDelete?.(material)}>
            <i className="bi bi-trash" />
          </button>
        </>
      )}
    </div>
  );
}
