import { TipoMaterial } from "@prisma/client";

export interface Material {
    id: number;
    añoCursada: number | null;
    archivo: string; 
    descripcion: string | null;
    fecha: Date;
    numeroParcial: number | null;
    titulo: string;
    materiaId: number;
    carreraId: number;
    tipo: TipoMaterial;
    userId: number;
    comisionId: number | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface MaterialWithUser extends Material {
    username: string | null;
    profesorNombre: string | null;
    profesorId: number | null;
    carreraNombre: string | null;
    materiaNombre: string | null;
    comisionNombre: string | null;
    comisionCodigo: string | null;
}

export interface CreateMaterialRequest {
    añoCursada?: number;
    archivo: string;
    descripcion?: string;
    numeroParcial?: number | null;
    titulo: string;
    materiaId: number;
    carreraId: number;
    tipo: TipoMaterial;
    comisionId?: number;
}

export interface UpdateMaterialRequest {
    añoCursada?: number;
    archivo?: string;
    descripcion?: string;
    numeroParcial?: number | null;
    titulo?: string;
    materiaId?: number;
    carreraId?: number;
    tipo?: TipoMaterial;
    comisionId?: number | null;
}

export interface MaterialResponse {
    material: Material;
    message: string;
}

export interface MaterialsListResponse {
    materials: MaterialWithUser[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export interface MaterialFilters {
    comisionId?: number;
    materiaId?: number;
    profesorId?: number;
    tipo?: TipoMaterial;
    query?: string;
}
