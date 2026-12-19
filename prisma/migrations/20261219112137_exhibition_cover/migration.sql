-- AlterTable
ALTER TABLE "exhibition" ADD COLUMN     "coverId" TEXT;

-- CreateIndex
CREATE INDEX "exhibition_coverId_idx" ON "exhibition"("coverId");

-- AddForeignKey
ALTER TABLE "exhibition" ADD CONSTRAINT "exhibition_coverId_fkey" FOREIGN KEY ("coverId") REFERENCES "image"("id") ON DELETE SET NULL ON UPDATE CASCADE;
