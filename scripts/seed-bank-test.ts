process.env.DATABASE_URL ??= "file:./dev.db";
import { PrismaClient } from "../src/generated/prisma/client";
const prisma = new PrismaClient();
async function main() {
  const client = await prisma.client.create({
    data: { organizationId: "stone-orchid", name: "Bank Test Client", email: "bank-test@example.com" },
  });
  const booking = await prisma.booking.create({
    data: {
      organizationId: "stone-orchid", clientId: client.id, eventName: "Bank Test Event",
      startDate: new Date("2027-09-01"), endDate: new Date("2027-09-02"), status: "CONTRACT_SIGNED",
    },
  });
  const invoice = await prisma.invoice.create({
    data: { bookingId: booking.id, status: "SENT", amountDue: 300, lineItems: { create: [{ description: "Test", quantity: 1, unitAmount: 300 }] } },
  });
  console.log(invoice.id);
}
main().finally(() => prisma.$disconnect());
