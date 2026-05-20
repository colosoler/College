CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS "users_role_surname_name_idx"
  ON "users"("role", "surname", "name");

CREATE INDEX IF NOT EXISTS "comision_materia_profesorId_comisionId_materiaId_idx"
  ON "comision_materia"("profesorId", "comisionId", "materiaId");

CREATE INDEX IF NOT EXISTS "alumno_comision_alumnoId_activo_idx"
  ON "alumno_comision"("alumnoId", "activo");

CREATE INDEX IF NOT EXISTS "materials_comisionMateriaId_createdAt_idx"
  ON "materials"("comisionMateriaId", "createdAt" DESC);

CREATE INDEX IF NOT EXISTS "materials_tipo_createdAt_idx"
  ON "materials"("tipo", "createdAt" DESC);

CREATE INDEX IF NOT EXISTS "actividades_comisionMateriaId_fechaLimite_idx"
  ON "actividades"("comisionMateriaId", "fechaLimite");

CREATE INDEX IF NOT EXISTS "actividades_comisionMateriaId_createdAt_idx"
  ON "actividades"("comisionMateriaId", "createdAt" DESC);

CREATE INDEX IF NOT EXISTS "materials_titulo_trgm_idx"
  ON "materials" USING gin ("titulo" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "materials_descripcion_trgm_idx"
  ON "materials" USING gin ("descripcion" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "materias_nombre_trgm_idx"
  ON "materias" USING gin ("nombre" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "comisiones_nombre_trgm_idx"
  ON "comisiones" USING gin ("nombre" gin_trgm_ops);
