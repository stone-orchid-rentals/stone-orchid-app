import { NextResponse } from "next/server";
import { connection } from "next/server";
import fs from "node:fs";

function listDir(path: string) {
  try {
    return fs.readdirSync(path);
  } catch (e) {
    return `ERROR: ${(e as Error).message}`;
  }
}

export async function GET() {
  await connection();
  return NextResponse.json({
    cwd: process.cwd(),
    dirname: __dirname,
    varTask: listDir("/var/task"),
    varTaskChunks: listDir("/var/task/.next/server/chunks"),
    varTaskGenerated: listDir("/var/task/src/generated/prisma"),
    tmpPrismaEngines: listDir("/tmp/prisma-engines"),
  });
}
