-- AlterTable
ALTER TABLE "exhibition_item" ADD COLUMN     "artworkId" TEXT;

-- CreateIndex
CREATE INDEX "exhibition_item_artworkId_idx" ON "exhibition_item"("artworkId");

-- AddForeignKey
ALTER TABLE "exhibition_item" ADD CONSTRAINT "exhibition_item_artworkId_fkey" FOREIGN KEY ("artworkId") REFERENCES "artwork"("id") ON DELETE SET NULL ON UPDATE CASCADE;
