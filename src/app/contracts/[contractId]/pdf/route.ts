import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { textToPdf } from "@/lib/pdf";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ contractId: string }> }) {
  const { contractId } = await params;
  const contract = await prisma.contract.findUnique({ where: { id: contractId } });
  if (!contract) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let body = contract.content;
  if (contract.status === "SIGNED" && contract.signedAt) {
    body += `\n\nSigned electronically by ${contract.signerName} on ${contract.signedAt.toISOString().slice(0, 10)} (IP: ${contract.signerIp ?? "unknown"}).`;
  }

  const pdfBytes = await textToPdf("Rental Agreement", body);

  return new NextResponse(Buffer.from(pdfBytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="contract-${contract.id}.pdf"`,
    },
  });
}
