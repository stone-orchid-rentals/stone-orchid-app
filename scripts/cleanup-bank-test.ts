process.env.DATABASE_URL ??= "file:./dev.db";
import { PrismaClient } from "../src/generated/prisma/client";
const prisma = new PrismaClient();
async function main() {
  const invoiceId = "cmy4mf4bg0005vrkoohb6frnc";
  const bookingId = "cmy4mf4b90003vrkoym6knvz2";
  await prisma.bankTransaction.deleteMany({});
  await prisma.invoiceLineItem.deleteMany({ where: { invoiceId } });
  await prisma.invoice.deleteMany({ where: { id: invoiceId } });
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  await prisma.booking.deleteMany({ where: { id: bookingId } });
  if (booking) await prisma.client.deleteMany({ where: { id: booking.clientId } });
  console.log("done");
}
main().finally(() => prisma.$disconnect());
