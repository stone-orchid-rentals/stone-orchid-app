process.env.DATABASE_URL ??= "file:./dev.db";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient();

async function main() {
  const contractId = "cmy4m06c40005vr7gv9wp2cgq";
  const invoiceId = "cmy4m06cd0007vr7gq7opyvqa";
  const contract = await prisma.contract.findUnique({ where: { id: contractId } });
  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
  const bookingId = contract?.bookingId ?? invoice?.bookingId;

  await prisma.invoiceLineItem.deleteMany({ where: { invoiceId } });
  await prisma.invoice.deleteMany({ where: { id: invoiceId } });
  await prisma.contract.deleteMany({ where: { id: contractId } });
  if (bookingId) {
    const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
    await prisma.booking.deleteMany({ where: { id: bookingId } });
    if (booking) await prisma.client.deleteMany({ where: { id: booking.clientId } });
  }
  console.log("done");
}

main().finally(() => prisma.$disconnect());
