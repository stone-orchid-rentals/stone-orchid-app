process.env.DATABASE_URL ??= "file:./dev.db";
import { PrismaClient } from "../src/generated/prisma/client";
const prisma = new PrismaClient();
async function main() {
  await prisma.item.deleteMany({ where: { name: "Bulk Test Vase" } });
  await prisma.item.update({
    where: { id: "cmxwkqnlt0007vracs998okhd" },
    data: { description: null, qtyTotal: 20, dailyRate: 15 },
  });
  console.log("done");
}
main().finally(() => prisma.$disconnect());
