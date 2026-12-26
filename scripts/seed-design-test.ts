process.env.DATABASE_URL ??= "file:./dev.db";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient();

async function main() {
  const client = await prisma.client.create({
    data: { organizationId: "stone-orchid", name: "Design Test Client", email: "design-test@example.com" },
  });
  const booking = await prisma.booking.create({
    data: {
      organizationId: "stone-orchid",
      clientId: client.id,
      eventName: "Design Test Wedding",
      venue: "Test Venue",
      startDate: new Date("2027-08-01"),
      endDate: new Date("2027-08-02"),
      status: "INQUIRY",
    },
  });
  const contract = await prisma.contract.create({
    data: { bookingId: booking.id, status: "DRAFT", content: "RENTAL AGREEMENT\n\nStone Orchid Rentals and Design Test Client\n\nEvent: Design Test Wedding\nVenue: Test Venue\n\nTerms go here." },
  });
  const invoice = await prisma.invoice.create({
    data: { bookingId: booking.id, status: "SENT", amountDue: 250, lineItems: { create: [{ description: "Test item", quantity: 1, unitAmount: 250 }] } },
  });
  console.log(JSON.stringify({ contractId: contract.id, invoiceId: invoice.id }));
}

main().finally(() => prisma.$disconnect());
