process.env.DATABASE_URL ??= "file:./dev.db";
import { PrismaClient } from "../src/generated/prisma/client";
const prisma = new PrismaClient();
async function main() {
  const bookingId = "cmy4mj1w10003vr2wini16xzu";
  await prisma.invoiceLineItem.deleteMany({ where: { invoice: { bookingId } } });
  await prisma.invoice.deleteMany({ where: { bookingId } });
  await prisma.contract.deleteMany({ where: { bookingId } });
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  await prisma.booking.deleteMany({ where: { id: bookingId } });
  if (booking) await prisma.client.deleteMany({ where: { id: booking.clientId } });
  console.log("done");
}
main().finally(() => prisma.$disconnect());
