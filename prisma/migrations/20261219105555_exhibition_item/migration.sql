-- CreateTable
CREATE TABLE "exhibition_item" (
    "id" TEXT NOT NULL,
    "exhibitionId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "text" TEXT,
    "imageId" TEXT,
    "legend" TEXT,
    "source" TEXT,

    CONSTRAINT "exhibition_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exhibition_item_artist" (
    "itemId" TEXT NOT NULL,
    "artistId" TEXT NOT NULL,

    CONSTRAINT "exhibition_item_artist_pkey" PRIMARY KEY ("itemId","artistId")
);

-- CreateIndex
CREATE INDEX "exhibition_item_exhibitionId_idx" ON "exhibition_item"("exhibitionId");

-- CreateIndex
CREATE INDEX "exhibition_item_imageId_idx" ON "exhibition_item"("imageId");

-- CreateIndex
CREATE INDEX "exhibition_item_artist_artistId_idx" ON "exhibition_item_artist"("artistId");

-- AddForeignKey
ALTER TABLE "exhibition_item" ADD CONSTRAINT "exhibition_item_exhibitionId_fkey" FOREIGN KEY ("exhibitionId") REFERENCES "exhibition"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exhibition_item" ADD CONSTRAINT "exhibition_item_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "image"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exhibition_item_artist" ADD CONSTRAINT "exhibition_item_artist_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "exhibition_item"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exhibition_item_artist" ADD CONSTRAINT "exhibition_item_artist_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "artist"("id") ON DELETE CASCADE ON UPDATE CASCADE;
