export interface Materia {
  id: number;
  nombre: string;
  anio: number;
  descripcion: string | null;
}

export interface CreateMateriaRequest {
  nombre: string;
  anio: number;
  descripcion?: string;
}

export interface UpdateMateriaRequest {
  nombre?: string;
  anio?: number;
  descripcion?: string;
}

export interface MateriaResponse {
  materia: Materia;
  message: string;
}

export interface MateriasListResponse {
  materias: Materia[];
  total: number;
}