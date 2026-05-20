import { TipoMaterial, TipoRecursoMaterial } from "@prisma/client";

export interface Material {
    id: number;
    titulo: string;
    descripcion: string | null;
    archivo: string;
    tipoRecurso: TipoRecursoMaterial;
    tipo: TipoMaterial;
    fecha: Date;
    comisionMateriaId: number;
    numeroParcial: number | null;
    añoCursada: number | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface MaterialWithUser extends Material {
    profesorNombre: string | null;
    profesorId: number | null;
    materiaNombre: string | null;
    materiaId: number | null;
    comisionNombre: string | null;
    comisionId: number | null;
}

export interface CreateMaterialRequest {
    titulo: string;
    archivo: string;
    tipoRecurso?: TipoRecursoMaterial;
    tipo: TipoMaterial;
    comisionMateriaId: number;
    descripcion?: string;
    numeroParcial?: number | null;
    añoCursada?: number;
}

export interface UpdateMaterialRequest {
    titulo?: string;
    archivo?: string;
    tipoRecurso?: TipoRecursoMaterial;
    tipo?: TipoMaterial;
    comisionMateriaId?: number;
    descripcion?: string;
    numeroParcial?: number | null;
    añoCursada?: number;
}

export interface MaterialFilters {
    comisionId?: number;
    materiaId?: number;
    profesorId?: number;
    tipo?: TipoMaterial;
    query?: string;
}
