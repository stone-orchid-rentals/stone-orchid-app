process.env.DATABASE_URL ??= "file:./dev.db";
import { PrismaClient } from "../src/generated/prisma/client";
const prisma = new PrismaClient();
async function main() {
  await prisma.item.deleteMany({ where: { name: "Photo Upload Test Item" } });
  console.log("done");
}
main().finally(() => prisma.$disconnect());
