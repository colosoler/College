-- CreateEnum
CREATE TYPE "PreguntaTipo" AS ENUM ('ABIERTA', 'MULTIPLE_CHOICE');

-- CreateTable
CREATE TABLE "actividades" (
    "id" SERIAL NOT NULL,
    "titulo" VARCHAR(180) NOT NULL,
    "descripcion" TEXT,
    "fechaLimite" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "comisionMateriaId" INTEGER NOT NULL,

    CONSTRAINT "actividades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "actividad_preguntas" (
    "id" SERIAL NOT NULL,
    "actividadId" INTEGER NOT NULL,
    "enunciado" TEXT NOT NULL,
    "tipo" "PreguntaTipo" NOT NULL,
    "respuestaCorrecta" TEXT NOT NULL,
    "opciones" JSONB,
    "orden" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "actividad_preguntas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "actividad_entregas" (
    "id" SERIAL NOT NULL,
    "actividadId" INTEGER NOT NULL,
    "alumnoId" INTEGER NOT NULL,
    "nota" INTEGER NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "actividad_entregas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "actividad_respuestas" (
    "id" SERIAL NOT NULL,
    "entregaId" INTEGER NOT NULL,
    "preguntaId" INTEGER NOT NULL,
    "respuesta" TEXT NOT NULL,
    "correcta" BOOLEAN NOT NULL,

    CONSTRAINT "actividad_respuestas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "actividades_comisionMateriaId_idx" ON "actividades"("comisionMateriaId");

-- CreateIndex
CREATE INDEX "actividades_fechaLimite_idx" ON "actividades"("fechaLimite");

-- CreateIndex
CREATE INDEX "actividad_preguntas_actividadId_idx" ON "actividad_preguntas"("actividadId");

-- CreateIndex
CREATE INDEX "actividad_entregas_alumnoId_idx" ON "actividad_entregas"("alumnoId");

-- CreateIndex
CREATE UNIQUE INDEX "actividad_entregas_actividadId_alumnoId_key" ON "actividad_entregas"("actividadId", "alumnoId");

-- CreateIndex
CREATE INDEX "actividad_respuestas_preguntaId_idx" ON "actividad_respuestas"("preguntaId");

-- CreateIndex
CREATE UNIQUE INDEX "actividad_respuestas_entregaId_preguntaId_key" ON "actividad_respuestas"("entregaId", "preguntaId");

-- AddForeignKey
ALTER TABLE "actividades" ADD CONSTRAINT "actividades_comisionMateriaId_fkey" FOREIGN KEY ("comisionMateriaId") REFERENCES "comision_materia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actividad_preguntas" ADD CONSTRAINT "actividad_preguntas_actividadId_fkey" FOREIGN KEY ("actividadId") REFERENCES "actividades"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actividad_entregas" ADD CONSTRAINT "actividad_entregas_actividadId_fkey" FOREIGN KEY ("actividadId") REFERENCES "actividades"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actividad_entregas" ADD CONSTRAINT "actividad_entregas_alumnoId_fkey" FOREIGN KEY ("alumnoId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actividad_respuestas" ADD CONSTRAINT "actividad_respuestas_entregaId_fkey" FOREIGN KEY ("entregaId") REFERENCES "actividad_entregas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actividad_respuestas" ADD CONSTRAINT "actividad_respuestas_preguntaId_fkey" FOREIGN KEY ("preguntaId") REFERENCES "actividad_preguntas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
