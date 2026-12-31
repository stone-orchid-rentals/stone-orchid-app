import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { toCsv } from "@/lib/csv";

const HEADERS = ["Date", "Client", "Event", "Invoice status", "Amount paid", "Tax collected", "Memo"];

export async function GET() {
  const invoices = await prisma.invoice.findMany({
    where: { booking: { organizationId: DEFAULT_ORG_ID }, status: { in: ["PAID", "PARTIALLY_PAID"] } },
    include: { lineItems: true, booking: { include: { client: true } } },
    orderBy: { paidAt: "desc" },
  });

  const rows = [
    HEADERS,
    ...invoices.map((inv) => {
      const tax = inv.lineItems
        .filter((li) => li.description.startsWith("Sales tax"))
        .reduce((sum, li) => sum + li.quantity * Number(li.unitAmount), 0);
      const date = inv.paidAt ?? inv.createdAt;

      return [
        date.toISOString().slice(0, 10),
        inv.booking.client.name,
        inv.booking.eventName ?? "",
        inv.status,
        Number(inv.amountPaid).toFixed(2),
        tax.toFixed(2),
        `Invoice ${inv.id}`,
      ];
    }),
  ];

  return new NextResponse(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="stone-orchid-transactions-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
