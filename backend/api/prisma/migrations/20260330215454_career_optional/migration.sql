/*
  Warnings:

  - The values [USER] on the enum `Role` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `cantidadReportes` on the `materials` table. All the data in the column will be lost.
  - You are about to drop the column `comision` on the `materials` table. All the data in the column will be lost.
  - You are about to drop the column `downvotes` on the `materials` table. All the data in the column will be lost.
  - You are about to drop the column `upvotes` on the `materials` table. All the data in the column will be lost.
  - You are about to drop the `material_votes` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `reportes` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "Role_new" AS ENUM ('ALUMNO', 'PROFESOR', 'ADMIN');
ALTER TABLE "public"."users" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "users" ALTER COLUMN "role" TYPE "Role_new" USING ("role"::text::"Role_new");
ALTER TYPE "Role" RENAME TO "Role_old";
ALTER TYPE "Role_new" RENAME TO "Role";
DROP TYPE "public"."Role_old";
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'ALUMNO';
COMMIT;

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "TipoMaterial" ADD VALUE 'GUIA';
ALTER TYPE "TipoMaterial" ADD VALUE 'VIDEO';
ALTER TYPE "TipoMaterial" ADD VALUE 'PRESENTACION';

-- DropForeignKey
ALTER TABLE "public"."favoritos" DROP CONSTRAINT "favoritos_userId_fkey";

-- DropForeignKey
ALTER TABLE "public"."material_votes" DROP CONSTRAINT "material_votes_materialId_fkey";

-- DropForeignKey
ALTER TABLE "public"."material_votes" DROP CONSTRAINT "material_votes_userId_fkey";

-- DropForeignKey
ALTER TABLE "public"."reportes" DROP CONSTRAINT "reportes_materialId_fkey";

-- DropForeignKey
ALTER TABLE "public"."reportes" DROP CONSTRAINT "reportes_userId_fkey";

-- DropForeignKey
ALTER TABLE "public"."users" DROP CONSTRAINT "users_careerId_fkey";

-- AlterTable
ALTER TABLE "favoritos" ADD COLUMN     "carpetaId" INTEGER;

-- AlterTable
ALTER TABLE "materials" DROP COLUMN "cantidadReportes",
DROP COLUMN "comision",
DROP COLUMN "downvotes",
DROP COLUMN "upvotes",
ADD COLUMN     "comisionId" INTEGER;

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "careerId" DROP NOT NULL,
ALTER COLUMN "role" SET DEFAULT 'ALUMNO';

-- DropTable
DROP TABLE "public"."material_votes";

-- DropTable
DROP TABLE "public"."reportes";

-- DropEnum
DROP TYPE "public"."MotivoReporte";

-- CreateTable
CREATE TABLE "comisiones" (
    "id" SERIAL NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "codigo" VARCHAR(20) NOT NULL,
    "descripcion" TEXT,
    "anio" INTEGER NOT NULL,
    "cuatrimestre" INTEGER,
    "profesorId" INTEGER NOT NULL,
    "materiaId" INTEGER NOT NULL,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "comisiones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alumno_comision" (
    "id" SERIAL NOT NULL,
    "alumnoId" INTEGER NOT NULL,
    "comisionId" INTEGER NOT NULL,
    "fechaInscripcion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "alumno_comision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "carpetas_favoritos" (
    "id" SERIAL NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "color" VARCHAR(20),
    "userId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "carpetas_favoritos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "comisiones_codigo_key" ON "comisiones"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "alumno_comision_alumnoId_comisionId_key" ON "alumno_comision"("alumnoId", "comisionId");

-- CreateIndex
CREATE UNIQUE INDEX "carpetas_favoritos_userId_nombre_key" ON "carpetas_favoritos"("userId", "nombre");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_careerId_fkey" FOREIGN KEY ("careerId") REFERENCES "carreras"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comisiones" ADD CONSTRAINT "comisiones_profesorId_fkey" FOREIGN KEY ("profesorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comisiones" ADD CONSTRAINT "comisiones_materiaId_fkey" FOREIGN KEY ("materiaId") REFERENCES "materias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alumno_comision" ADD CONSTRAINT "alumno_comision_alumnoId_fkey" FOREIGN KEY ("alumnoId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alumno_comision" ADD CONSTRAINT "alumno_comision_comisionId_fkey" FOREIGN KEY ("comisionId") REFERENCES "comisiones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carpetas_favoritos" ADD CONSTRAINT "carpetas_favoritos_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "materials" ADD CONSTRAINT "materials_comisionId_fkey" FOREIGN KEY ("comisionId") REFERENCES "comisiones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favoritos" ADD CONSTRAINT "favoritos_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favoritos" ADD CONSTRAINT "favoritos_carpetaId_fkey" FOREIGN KEY ("carpetaId") REFERENCES "carpetas_favoritos"("id") ON DELETE SET NULL ON UPDATE CASCADE;
