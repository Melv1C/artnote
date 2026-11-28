/*
  Warnings:

  - You are about to drop the column `referrer` on the `page_view` table. All the data in the column will be lost.
  - You are about to drop the column `sessionId` on the `page_view` table. All the data in the column will be lost.
  - You are about to drop the column `userAgent` on the `page_view` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "page_view" DROP COLUMN "referrer",
DROP COLUMN "sessionId",
DROP COLUMN "userAgent";
