import { Pagination } from '../../../Components/Pagination';
import { MaterialCard } from './MaterialCard';
import { MaterialEmptyState } from './MaterialEmptyState';

export function MaterialGrid({
  materials,
  isLoading,
  isFetching,
  pagination,
  page,
  onPageChange,
  emptyTitle,
  emptyDescription,
  emptyAction,
  mode = 'student',
  showMateria = true,
  showProfesor = false,
  showComision = false,
  onShare,
  onEdit,
  onDelete,
}) {
  if (isLoading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-success">
          <span className="visually-hidden">Cargando...</span>
        </div>
      </div>
    );
  }

  if (!materials.length) {
    return (
      <MaterialEmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <>
      <div className="row g-3">
        {materials.map((material) => (
          <div key={material.id} className="col-md-6 col-lg-4">
            <MaterialCard
              material={material}
              mode={mode}
              showMateria={showMateria}
              showProfesor={showProfesor}
              showComision={showComision}
              onShare={onShare}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          </div>
        ))}
      </div>

      <Pagination
        currentPage={page}
        totalPages={pagination.totalPages}
        onPageChange={onPageChange}
        isLoading={isFetching}
      />
    </>
  );
}
