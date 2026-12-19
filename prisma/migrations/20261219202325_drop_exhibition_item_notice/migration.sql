/*
  Warnings:

  - You are about to drop the column `artworkId` on the `exhibition_item` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "exhibition_item" DROP CONSTRAINT "exhibition_item_artworkId_fkey";

-- DropIndex
DROP INDEX "exhibition_item_artworkId_idx";

-- AlterTable
ALTER TABLE "exhibition_item" DROP COLUMN "artworkId";
