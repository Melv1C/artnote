-- CreateIndex
CREATE INDEX "artwork_status_publishedAt_idx" ON "artwork"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "artwork_writerId_idx" ON "artwork"("writerId");

-- CreateIndex
CREATE INDEX "artwork_placeId_idx" ON "artwork"("placeId");

-- CreateIndex
CREATE INDEX "artwork_artist_artistId_idx" ON "artwork_artist"("artistId");
