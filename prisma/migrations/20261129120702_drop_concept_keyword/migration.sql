/*
  Warnings:

  - You are about to drop the `concept` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `keyword` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "concept" DROP CONSTRAINT "concept_createdById_fkey";

-- DropForeignKey
ALTER TABLE "concept" DROP CONSTRAINT "concept_updatedById_fkey";

-- DropForeignKey
ALTER TABLE "keyword" DROP CONSTRAINT "keyword_createdById_fkey";

-- DropForeignKey
ALTER TABLE "keyword" DROP CONSTRAINT "keyword_updatedById_fkey";

-- DropTable
DROP TABLE "concept";

-- DropTable
DROP TABLE "keyword";
