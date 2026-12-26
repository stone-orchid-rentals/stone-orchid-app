import { NextResponse } from "next/server";
import fs from "node:fs";

export const dynamic = "force-dynamic";

function listDir(path: string) {
  try {
    return fs.readdirSync(path);
  } catch (e) {
    return `ERROR: ${(e as Error).message}`;
  }
}

export async function GET() {
  return NextResponse.json({
    cwd: process.cwd(),
    dirname: __dirname,
    varTask: listDir("/var/task"),
    varTaskChunks: listDir("/var/task/.next/server/chunks"),
    varTaskGenerated: listDir("/var/task/src/generated/prisma"),
    tmpPrismaEngines: listDir("/tmp/prisma-engines"),
  });
}
