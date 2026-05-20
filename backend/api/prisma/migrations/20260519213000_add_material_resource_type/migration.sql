CREATE TYPE "TipoRecursoMaterial" AS ENUM ('PDF', 'LINK');

ALTER TABLE "materials"
ADD COLUMN "tipoRecurso" "TipoRecursoMaterial" NOT NULL DEFAULT 'PDF';
