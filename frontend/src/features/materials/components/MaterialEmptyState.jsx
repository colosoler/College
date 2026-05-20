export function MaterialEmptyState({
  icon = 'bi-folder2-open',
  title = 'No hay materiales',
  description,
  action,
  admin = false,
}) {
  if (admin) {
    return (
      <div className="admin-empty-state">
        <i className={`bi ${icon}`} />
        <h4 className="mt-3">{title}</h4>
        {description && <p className="text-muted">{description}</p>}
        {action}
      </div>
    );
  }

  return (
    <div className="text-center py-5">
      <i className={`bi ${icon}`} style={{ fontSize: '4rem', color: 'var(--border-color)' }} />
      <h4 className="mt-3">{title}</h4>
      {description && <p className="text-muted">{description}</p>}
      {action}
    </div>
  );
}
