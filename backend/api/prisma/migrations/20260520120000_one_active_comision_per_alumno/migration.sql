WITH ranked_active_enrollments AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY "alumnoId"
      ORDER BY "createdAt" DESC, id DESC
    ) AS rn
  FROM "alumno_comision"
  WHERE activo = true
)
UPDATE "alumno_comision"
SET activo = false
WHERE id IN (
  SELECT id
  FROM ranked_active_enrollments
  WHERE rn > 1
);

CREATE UNIQUE INDEX IF NOT EXISTS "alumno_comision_one_active_per_alumno_key"
ON "alumno_comision" ("alumnoId")
WHERE activo = true;
