-- CreateEnum
CREATE TYPE "PartnerBookingStatus" AS ENUM ('TENTATIVE', 'FINAL');

-- CreateTable
CREATE TABLE "PartnerBooking" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "clientName" TEXT NOT NULL,
    "eventName" TEXT,
    "venue" TEXT,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "status" "PartnerBookingStatus" NOT NULL DEFAULT 'TENTATIVE',
    "pricingNotes" TEXT,
    "notes" TEXT,
    "convertedProposalId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PartnerBooking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PartnerBookingItem" (
    "id" TEXT NOT NULL,
    "partnerBookingId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "PartnerBookingItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PartnerBooking_convertedProposalId_key" ON "PartnerBooking"("convertedProposalId");

-- CreateIndex
CREATE INDEX "PartnerBooking_organizationId_idx" ON "PartnerBooking"("organizationId");

-- CreateIndex
CREATE INDEX "PartnerBookingItem_partnerBookingId_idx" ON "PartnerBookingItem"("partnerBookingId");

-- CreateIndex
CREATE INDEX "PartnerBookingItem_itemId_idx" ON "PartnerBookingItem"("itemId");

-- AddForeignKey
ALTER TABLE "PartnerBooking" ADD CONSTRAINT "PartnerBooking_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PartnerBooking" ADD CONSTRAINT "PartnerBooking_convertedProposalId_fkey" FOREIGN KEY ("convertedProposalId") REFERENCES "Proposal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PartnerBookingItem" ADD CONSTRAINT "PartnerBookingItem_partnerBookingId_fkey" FOREIGN KEY ("partnerBookingId") REFERENCES "PartnerBooking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PartnerBookingItem" ADD CONSTRAINT "PartnerBookingItem_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
