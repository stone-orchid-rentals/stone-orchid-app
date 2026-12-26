process.env.DATABASE_URL ??= "file:./dev.db";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient();

async function main() {
  const { count } = await prisma.client.deleteMany({ where: { name: "CRM Test — No Bookings Yet" } });
  console.log(`Removed ${count} test client(s).`);
}

main().finally(() => prisma.$disconnect());
