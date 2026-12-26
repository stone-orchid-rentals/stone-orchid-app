process.env.DATABASE_URL ??= "file:./dev.db";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.client.create({
    data: {
      organizationId: "stone-orchid",
      name: "CRM Test — No Bookings Yet",
      email: "crmtest@example.com",
      phone: "555-999-0000",
    },
  });
  console.log("done");
}

main().finally(() => prisma.$disconnect());
