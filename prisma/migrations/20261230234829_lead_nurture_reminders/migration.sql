-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ReminderType" ADD VALUE 'INQUIRY_FOLLOWUP';
ALTER TYPE "ReminderType" ADD VALUE 'PROPOSAL_FOLLOWUP';

-- DropForeignKey
ALTER TABLE "Reminder" DROP CONSTRAINT "Reminder_bookingId_fkey";

-- AlterTable
ALTER TABLE "Reminder" ADD COLUMN     "proposalId" TEXT,
ALTER COLUMN "bookingId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "Reminder_proposalId_type_idx" ON "Reminder"("proposalId", "type");

-- AddForeignKey
ALTER TABLE "Reminder" ADD CONSTRAINT "Reminder_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reminder" ADD CONSTRAINT "Reminder_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "Proposal"("id") ON DELETE SET NULL ON UPDATE CASCADE;
