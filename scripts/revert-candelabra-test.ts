process.env.DATABASE_URL ??= "file:./dev.db";
import { PrismaClient } from "../src/generated/prisma/client";
const prisma = new PrismaClient();
async function main() {
  await prisma.item.update({
    where: { id: "cmxwkqnm10009vracx2m4lpxh" },
    data: { lowStockThreshold: null, dimensions: null, condition: "GOOD", conditionNotes: null },
  });
  console.log("done");
}
main().finally(() => prisma.$disconnect());
