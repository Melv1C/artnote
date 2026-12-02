-- CreateTable
CREATE TABLE "saved_artwork" (
    "userId" TEXT NOT NULL,
    "artworkId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_artwork_pkey" PRIMARY KEY ("userId","artworkId")
);

-- CreateIndex
CREATE INDEX "saved_artwork_artworkId_idx" ON "saved_artwork"("artworkId");

-- AddForeignKey
ALTER TABLE "saved_artwork" ADD CONSTRAINT "saved_artwork_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_artwork" ADD CONSTRAINT "saved_artwork_artworkId_fkey" FOREIGN KEY ("artworkId") REFERENCES "artwork"("id") ON DELETE CASCADE ON UPDATE CASCADE;
