CREATE INDEX IF NOT EXISTS "materias_anio_nombre_idx" ON "materias"("anio", "nombre");

CREATE INDEX IF NOT EXISTS "comisiones_anio_nombre_idx" ON "comisiones"("anio", "nombre");

CREATE INDEX IF NOT EXISTS "comision_materia_profesorId_idx" ON "comision_materia"("profesorId");
CREATE INDEX IF NOT EXISTS "comision_materia_materiaId_idx" ON "comision_materia"("materiaId");

CREATE INDEX IF NOT EXISTS "alumno_comision_comisionId_idx" ON "alumno_comision"("comisionId");

CREATE INDEX IF NOT EXISTS "materials_comisionMateriaId_idx" ON "materials"("comisionMateriaId");
CREATE INDEX IF NOT EXISTS "materials_tipo_idx" ON "materials"("tipo");
CREATE INDEX IF NOT EXISTS "materials_createdAt_idx" ON "materials"("createdAt");
