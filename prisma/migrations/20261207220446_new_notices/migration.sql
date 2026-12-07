-- AlterTable
ALTER TABLE "user" ADD COLUMN     "noticesSeenAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "notice_opening" (
    "userId" TEXT NOT NULL,
    "artworkId" TEXT NOT NULL,
    "openedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notice_opening_pkey" PRIMARY KEY ("userId","artworkId")
);

-- CreateIndex
CREATE INDEX "notice_opening_artworkId_idx" ON "notice_opening"("artworkId");

-- AddForeignKey
ALTER TABLE "notice_opening" ADD CONSTRAINT "notice_opening_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notice_opening" ADD CONSTRAINT "notice_opening_artworkId_fkey" FOREIGN KEY ("artworkId") REFERENCES "artwork"("id") ON DELETE CASCADE ON UPDATE CASCADE;
