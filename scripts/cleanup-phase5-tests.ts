process.env.DATABASE_URL ??= "file:./dev.db";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient();

async function main() {
  const bookingId = "cmy4lo5h40003vri85uo4jitb";
  await prisma.reminder.deleteMany({ where: { bookingId } });
  await prisma.invoice.deleteMany({ where: { bookingId } });
  await prisma.contract.deleteMany({ where: { bookingId } });
  await prisma.booking.deleteMany({ where: { id: bookingId } });
  const clientId = "cmy4lo5h30001vri8qvsfueez";
  await prisma.clientNote.deleteMany({ where: { clientId } });
  await prisma.client.deleteMany({ where: { id: clientId } });
  console.log("done");
}

main().finally(() => prisma.$disconnect());
