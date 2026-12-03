-- CreateTable
CREATE TABLE "artwork_term" (
    "id" TEXT NOT NULL,
    "artworkId" TEXT NOT NULL,
    "termId" TEXT NOT NULL,

    CONSTRAINT "artwork_term_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "artwork_term_termId_idx" ON "artwork_term"("termId");

-- CreateIndex
CREATE UNIQUE INDEX "artwork_term_artworkId_termId_key" ON "artwork_term"("artworkId", "termId");

-- AddForeignKey
ALTER TABLE "artwork_term" ADD CONSTRAINT "artwork_term_artworkId_fkey" FOREIGN KEY ("artworkId") REFERENCES "artwork"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "artwork_term" ADD CONSTRAINT "artwork_term_termId_fkey" FOREIGN KEY ("termId") REFERENCES "term"("id") ON DELETE CASCADE ON UPDATE CASCADE;
