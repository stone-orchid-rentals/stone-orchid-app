process.env.DATABASE_URL ??= "file:./dev.db";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient();
const DAY_MS = 1000 * 60 * 60 * 24;
const ORG_ID = "stone-orchid";

async function main() {
  const item = await prisma.item.findFirstOrThrow({ where: { organizationId: ORG_ID } });

  // Scenario 1: contract sent 4 days ago, still unsigned -> CONTRACT_UNSIGNED
  const clientA = await prisma.client.create({
    data: { organizationId: ORG_ID, name: "Reminder Test — Unsigned Contract", email: "unsigned@example.com" },
  });
  const bookingA = await prisma.booking.create({
    data: {
      organizationId: ORG_ID,
      clientId: clientA.id,
      eventName: "Unsigned Contract Test",
      startDate: new Date(Date.now() + 30 * DAY_MS),
      endDate: new Date(Date.now() + 31 * DAY_MS),
      status: "CONTRACT_SENT",
      items: { create: [{ itemId: item.id, quantity: 1 }] },
    },
  });
  await prisma.contract.create({
    data: {
      bookingId: bookingA.id,
      status: "SENT",
      content: "test contract",
      createdAt: new Date(Date.now() - 4 * DAY_MS),
    },
  });

  // Scenario 2: invoice sent, unpaid, event in 3 days -> PAYMENT_DUE
  const clientB = await prisma.client.create({
    data: { organizationId: ORG_ID, name: "Reminder Test — Payment Due", email: "paymentdue@example.com" },
  });
  const bookingB = await prisma.booking.create({
    data: {
      organizationId: ORG_ID,
      clientId: clientB.id,
      eventName: "Payment Due Test",
      startDate: new Date(Date.now() + 3 * DAY_MS),
      endDate: new Date(Date.now() + 4 * DAY_MS),
      status: "CONTRACT_SIGNED",
      items: { create: [{ itemId: item.id, quantity: 1 }] },
    },
  });
  await prisma.invoice.create({
    data: { bookingId: bookingB.id, status: "SENT", amountDue: 200 },
  });

  // Scenario 3: paid, event in 1 day, not yet delivered -> DELIVERY_UPCOMING
  const clientC = await prisma.client.create({
    data: { organizationId: ORG_ID, name: "Reminder Test — Delivery Upcoming" },
  });
  await prisma.booking.create({
    data: {
      organizationId: ORG_ID,
      clientId: clientC.id,
      eventName: "Delivery Upcoming Test",
      startDate: new Date(Date.now() + 1 * DAY_MS),
      endDate: new Date(Date.now() + 2 * DAY_MS),
      status: "PAID",
      items: { create: [{ itemId: item.id, quantity: 1 }] },
    },
  });

  // Scenario 4: delivered, event ended 2 days ago, not returned -> RETURN_DUE
  const clientD = await prisma.client.create({
    data: { organizationId: ORG_ID, name: "Reminder Test — Return Due" },
  });
  await prisma.booking.create({
    data: {
      organizationId: ORG_ID,
      clientId: clientD.id,
      eventName: "Return Due Test",
      startDate: new Date(Date.now() - 4 * DAY_MS),
      endDate: new Date(Date.now() - 2 * DAY_MS),
      status: "DELIVERED",
      deliveredAt: new Date(Date.now() - 4 * DAY_MS),
      items: { create: [{ itemId: item.id, quantity: 1 }] },
    },
  });

  console.log("Seeded 4 reminder test bookings:", bookingA.id, bookingB.id);
}

main().finally(() => prisma.$disconnect());
