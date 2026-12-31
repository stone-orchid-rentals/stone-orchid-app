-- AlterTable
ALTER TABLE "BookingItem" ADD COLUMN     "quantityDamaged" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "quantityMissing" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "quantityReturned" INTEGER,
ADD COLUMN     "returnNotes" TEXT,
ADD COLUMN     "returnedAt" TIMESTAMP(3);
