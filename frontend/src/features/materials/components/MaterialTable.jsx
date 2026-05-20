import { Pagination } from '../../../Components/Pagination';
import {
  getMaterialComisionName,
  getMaterialMateriaName,
  getMaterialProfessorName,
  getMaterialTitle,
  getMaterialTypeLabel,
} from '../utils/materialFormatters';
import { MaterialActions } from './MaterialActions';
import { MaterialEmptyState } from './MaterialEmptyState';

export function MaterialTable({
  materials,
  isLoading,
  isFetching,
  pagination,
  page,
  onPageChange,
  onDelete,
}) {
  if (isLoading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
      </div>
    );
  }

  if (!materials.length) {
    return (
      <MaterialEmptyState
        admin
        icon="bi-file-earmark-text"
        title="No se encontro ningun material"
        description="Ajusta tu busqueda o prueba con otro termino."
      />
    );
  }

  return (
    <>
      <div className="table-responsive">
        <table className="admin-table w-100">
          <thead>
            <tr>
              <th>Titulo</th>
              <th>Materia</th>
              <th>Comision</th>
              <th>Tipo</th>
              <th>Subido por</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {materials.map((material) => (
              <tr key={material.id}>
                <td>{getMaterialTitle(material)}</td>
                <td>{getMaterialMateriaName(material)}</td>
                <td>{getMaterialComisionName(material)}</td>
                <td>{getMaterialTypeLabel(material.tipo)}</td>
                <td>{getMaterialProfessorName(material)}</td>
                <td>
                  <MaterialActions
                    material={material}
                    mode="admin"
                    variant="table"
                    onDelete={onDelete}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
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
