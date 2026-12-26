process.env.DATABASE_URL ??= "file:./dev.db";
import { PrismaClient } from "../src/generated/prisma/client";
const prisma = new PrismaClient();
async function main() {
  const client = await prisma.client.create({
    data: { organizationId: "stone-orchid", name: "Email Test Client", email: "email-test@example.com" },
  });
  const booking = await prisma.booking.create({
    data: { organizationId: "stone-orchid", clientId: client.id, eventName: "Email Test Event", startDate: new Date("2027-10-01"), endDate: new Date("2027-10-02"), status: "INQUIRY" },
  });
  const contract = await prisma.contract.create({ data: { bookingId: booking.id, status: "DRAFT", content: "Test agreement" } });
  const invoice = await prisma.invoice.create({ data: { bookingId: booking.id, status: "DRAFT", amountDue: 100, lineItems: { create: [{ description: "Test", quantity: 1, unitAmount: 100 }] } } });
  console.log(JSON.stringify({ contractId: contract.id, invoiceId: invoice.id }));
}
main().finally(() => prisma.$disconnect());
