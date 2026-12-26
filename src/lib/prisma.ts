import path from "node:path";
import fs from "node:fs";
import { PrismaClient } from "@/generated/prisma/client";

if (process.platform === "linux" && !process.env.PRISMA_QUERY_ENGINE_LIBRARY) {
  const engineDir = path.join(process.cwd(), "src/generated/prisma");
  try {
    const engineFile = fs
      .readdirSync(engineDir)
      .find((f) => f.startsWith("libquery_engine-") && f.endsWith(".so.node"));
    if (engineFile) {
      process.env.PRISMA_QUERY_ENGINE_LIBRARY = path.join(engineDir, engineFile);
    }
  } catch {
    // directory not found; fall back to Prisma's default resolution
  }
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
