-- CreateTable
CREATE TABLE "ItemUnit" (
    "id" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    "condition" "ItemCondition" NOT NULL DEFAULT 'GOOD',
    "conditionNotes" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ItemUnit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingItemUnit" (
    "id" TEXT NOT NULL,
    "bookingItemId" TEXT NOT NULL,
    "itemUnitId" TEXT NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookingItemUnit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ItemUnit_itemId_idx" ON "ItemUnit"("itemId");

-- CreateIndex
CREATE UNIQUE INDEX "ItemUnit_itemId_tag_key" ON "ItemUnit"("itemId", "tag");

-- CreateIndex
CREATE INDEX "BookingItemUnit_itemUnitId_idx" ON "BookingItemUnit"("itemUnitId");

-- CreateIndex
CREATE UNIQUE INDEX "BookingItemUnit_bookingItemId_itemUnitId_key" ON "BookingItemUnit"("bookingItemId", "itemUnitId");

-- AddForeignKey
ALTER TABLE "ItemUnit" ADD CONSTRAINT "ItemUnit_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingItemUnit" ADD CONSTRAINT "BookingItemUnit_bookingItemId_fkey" FOREIGN KEY ("bookingItemId") REFERENCES "BookingItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingItemUnit" ADD CONSTRAINT "BookingItemUnit_itemUnitId_fkey" FOREIGN KEY ("itemUnitId") REFERENCES "ItemUnit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
