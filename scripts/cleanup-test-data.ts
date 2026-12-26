process.env.DATABASE_URL ??= "file:./dev.db";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient();

async function main() {
  const testClientNames = [
    "Test Client Overbook",
    "Second Client Conflict Test",
    "Third Client Non Conflict",
    "Lead Test",
    "Contract Flow Tester",
  ];
  const clients = await prisma.client.findMany({ where: { name: { in: testClientNames } } });
  const clientIds = clients.map((c) => c.id);

  const bookings = await prisma.booking.findMany({ where: { clientId: { in: clientIds } } });
  const bookingIds = bookings.map((b) => b.id);

  await prisma.contract.deleteMany({ where: { bookingId: { in: bookingIds } } });
  await prisma.bookingItem.deleteMany({ where: { bookingId: { in: bookingIds } } });
  await prisma.booking.deleteMany({ where: { id: { in: bookingIds } } });
  await prisma.client.deleteMany({ where: { id: { in: clientIds } } });

  console.log(`Removed ${bookingIds.length} test bookings and ${clientIds.length} test clients.`);
}

main().finally(() => prisma.$disconnect());
