-- AlterTable
ALTER TABLE "exhibition_item" ADD COLUMN     "placeId" TEXT;

-- CreateIndex
CREATE INDEX "exhibition_item_placeId_idx" ON "exhibition_item"("placeId");

-- AddForeignKey
ALTER TABLE "exhibition_item" ADD CONSTRAINT "exhibition_item_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "place"("id") ON DELETE SET NULL ON UPDATE CASCADE;
