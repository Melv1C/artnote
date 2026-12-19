-- CreateTable
CREATE TABLE "exhibition" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "startText" TEXT,
    "endText" TEXT,
    "bibliography" TEXT,
    "status" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "writerId" TEXT NOT NULL,

    CONSTRAINT "exhibition_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "exhibition_status_publishedAt_idx" ON "exhibition"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "exhibition_writerId_idx" ON "exhibition"("writerId");

-- AddForeignKey
ALTER TABLE "exhibition" ADD CONSTRAINT "exhibition_writerId_fkey" FOREIGN KEY ("writerId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
