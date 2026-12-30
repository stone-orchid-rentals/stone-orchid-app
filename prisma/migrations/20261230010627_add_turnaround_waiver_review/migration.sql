-- AlterEnum
ALTER TYPE "ReminderType" ADD VALUE 'REVIEW_REQUEST';

-- AlterTable
ALTER TABLE "Item" ADD COLUMN     "turnaroundDays" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "damageWaiverPercent" DECIMAL(65,30),
ADD COLUMN     "reviewLink" TEXT;
