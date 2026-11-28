/*
  Warnings:

  - You are about to drop the column `birthDate` on the `artist` table. All the data in the column will be lost.
  - You are about to drop the column `deathDate` on the `artist` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "artist" DROP COLUMN "birthDate",
DROP COLUMN "deathDate";
