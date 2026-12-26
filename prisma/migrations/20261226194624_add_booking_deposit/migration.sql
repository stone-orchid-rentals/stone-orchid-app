-- CreateEnum
CREATE TYPE "DepositStatus" AS ENUM ('NONE', 'HELD', 'REFUNDED', 'FORFEITED');

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "depositAmount" DECIMAL(65,30),
ADD COLUMN     "depositPaidAt" TIMESTAMP(3),
ADD COLUMN     "depositRefundedAt" TIMESTAMP(3),
ADD COLUMN     "depositStatus" "DepositStatus" NOT NULL DEFAULT 'NONE';
