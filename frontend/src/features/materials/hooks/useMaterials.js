import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { materialService } from '../../../Services/api';

export const materialsQueryKeys = {
  all: ['materials'],
  list: (scope, params) => ['materials', scope, params],
};

function cleanParams(params) {
  return Object.entries(params).reduce((cleaned, [key, value]) => {
    if (value !== '' && value !== null && value !== undefined) {
      cleaned[key] = value;
    }
    return cleaned;
  }, {});
}

function normalizeMaterialsResponse(response, fallbackPage, fallbackLimit) {
  const payload = response?.data || {};
  const materials = payload.data || payload.materials || [];
  const total = payload.total ?? materials.length;
  const totalPages = payload.totalPages ?? Math.max(1, Math.ceil(total / fallbackLimit));

  return {
    materials: Array.isArray(materials) ? materials : [],
    pagination: {
      page: payload.page || fallbackPage,
      limit: payload.limit || fallbackLimit,
      total,
      totalPages: Math.max(1, totalPages || 1),
    },
  };
}

async function fetchMaterials(scope, params, page, limit) {
  if (scope === 'student') {
    return normalizeMaterialsResponse(await materialService.getForAlumno(params), page, limit);
  }

  if (scope === 'teacher') {
    return normalizeMaterialsResponse(await materialService.getByProfesor(params), page, limit);
  }

  if (scope === 'admin') {
    return normalizeMaterialsResponse(await materialService.getAll(params), page, limit);
  }

  if (scope === 'comision') {
    const { comisionId, ...rest } = params;
    return normalizeMaterialsResponse(await materialService.getByComision(comisionId, rest), page, limit);
  }

  return normalizeMaterialsResponse(await materialService.getAll(params), page, limit);
}

export function useMaterials({
  scope = 'admin',
  filters = {},
  page = 1,
  limit = 12,
  enabled = true,
} = {}) {
  const params = cleanParams({ page, limit, ...filters });

  const query = useQuery({
    queryKey: materialsQueryKeys.list(scope, params),
    queryFn: () => fetchMaterials(scope, params, page, limit),
    enabled,
    placeholderData: keepPreviousData,
  });

  return {
    ...query,
    materials: query.data?.materials || [],
    pagination: query.data?.pagination || { page, limit, total: 0, totalPages: 1 },
  };
}
