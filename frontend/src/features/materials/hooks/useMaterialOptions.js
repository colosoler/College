import { useQuery } from '@tanstack/react-query';
import { comisionService, materiaService, userService } from '../../../Services/api';

const CATALOG_STALE_TIME = 5 * 60 * 1000;

function readList(response, fallbackKey) {
  const payload = response?.data;
  const data = payload?.data || (fallbackKey ? payload?.[fallbackKey] : null) || payload || [];
  return Array.isArray(data) ? data : [];
}

export function useProfesorMaterialOptions() {
  return useQuery({
    queryKey: ['materials', 'options', 'profesor-comisiones'],
    queryFn: async () => {
      const response = await comisionService.getMyComisiones();
      return readList(response);
    },
    staleTime: CATALOG_STALE_TIME,
  });
}

export function useAdminMaterialOptions() {
  return useQuery({
    queryKey: ['materials', 'options', 'admin'],
    queryFn: async () => {
      const [materiasRes, usersRes, comisionesRes] = await Promise.all([
        materiaService.getAll(),
        userService.getAll({ role: 'PROFESOR', limit: 1000 }),
        comisionService.getAll({ limit: 1000 }),
      ]);

      return {
        materias: readList(materiasRes, 'materias'),
        profesores: readList(usersRes).filter((user) => user.role === 'PROFESOR'),
        comisiones: readList(comisionesRes),
      };
    },
    staleTime: CATALOG_STALE_TIME,
  });
}
