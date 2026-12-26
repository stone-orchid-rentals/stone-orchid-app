process.env.DATABASE_URL ??= "file:./dev.db";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient();

async function main() {
  const dupe = await prisma.client.create({
    data: {
      organizationId: "stone-orchid",
      name: "Template Test Client (duplicate)",
      email: "dupe-test@example.com",
      phone: "555-0000",
    },
  });
  await prisma.clientNote.create({ data: { clientId: dupe.id, body: "Note from duplicate record" } });
  console.log(dupe.id);
}

main().finally(() => prisma.$disconnect());
