-- DropForeignKey
ALTER TABLE "artwork_image" DROP CONSTRAINT "artwork_image_createdById_fkey";

-- DropForeignKey
ALTER TABLE "artwork_image" DROP CONSTRAINT "artwork_image_updatedById_fkey";

-- AlterTable
ALTER TABLE "artwork_image" DROP COLUMN "createdAt",
DROP COLUMN "createdById",
DROP COLUMN "updatedAt",
DROP COLUMN "updatedById";

