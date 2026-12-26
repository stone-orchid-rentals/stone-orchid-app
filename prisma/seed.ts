import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient();

async function main() {
  const org = await prisma.organization.upsert({
    where: { id: "stone-orchid" },
    update: {},
    create: { id: "stone-orchid", name: "Stone Orchid Rentals" },
  });

  const items = [
    { name: "White Phalaenopsis Orchid Arrangement (Large)", category: "Orchids", qtyTotal: 12, dailyRate: 45 },
    { name: "Purple Vanda Orchid Centerpiece", category: "Orchids", qtyTotal: 8, dailyRate: 55 },
    { name: "Gold Chiavari Chair", category: "Furniture", qtyTotal: 150, dailyRate: 6 },
    { name: "60in Round Table", category: "Furniture", qtyTotal: 20, dailyRate: 15 },
    { name: "Crystal Candelabra", category: "Decor", qtyTotal: 10, dailyRate: 35 },
    { name: "Greenery Garland (10ft)", category: "Decor", qtyTotal: 25, dailyRate: 20 },
  ];

  for (const item of items) {
    const existing = await prisma.item.findFirst({
      where: { organizationId: org.id, name: item.name },
    });
    if (!existing) {
      await prisma.item.create({ data: { ...item, organizationId: org.id } });
    }
  }

  const client = await prisma.client.upsert({
    where: { id: "demo-client" },
    update: {},
    create: {
      id: "demo-client",
      organizationId: org.id,
      name: "Jamie & Alex Rivera",
      email: "jamie.rivera@example.com",
      phone: "555-010-2938",
    },
  });

  const existingBooking = await prisma.booking.findFirst({
    where: { organizationId: org.id, clientId: client.id },
  });
  if (!existingBooking) {
    const phalaenopsis = await prisma.item.findFirst({
      where: { organizationId: org.id, name: items[0].name },
    });
    await prisma.booking.create({
      data: {
        organizationId: org.id,
        clientId: client.id,
        eventName: "Rivera Wedding",
        startDate: new Date("2027-04-10"),
        endDate: new Date("2027-04-12"),
        status: "CONTRACT_SIGNED",
        venue: "The Glass Pavilion, Sarasota FL",
        items: phalaenopsis
          ? { create: [{ itemId: phalaenopsis.id, quantity: 4 }] }
          : undefined,
      },
    });
  }

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
