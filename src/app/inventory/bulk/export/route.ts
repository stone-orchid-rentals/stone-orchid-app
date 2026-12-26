import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { toCsv } from "@/lib/csv";

const HEADERS = [
  "name",
  "description",
  "category",
  "qtyTotal",
  "dailyRate",
  "dimensions",
  "material",
  "storageLocation",
  "replacementCost",
  "condition",
  "conditionNotes",
  "lowStockThreshold",
];

export async function GET() {
  const items = await prisma.item.findMany({
    where: { organizationId: DEFAULT_ORG_ID, active: true },
    orderBy: { name: "asc" },
  });

  const rows = [
    HEADERS,
    ...items.map((item) => [
      item.name,
      item.description,
      item.category,
      item.qtyTotal,
      item.dailyRate?.toString() ?? "",
      item.dimensions,
      item.material,
      item.storageLocation,
      item.replacementCost?.toString() ?? "",
      item.condition,
      item.conditionNotes,
      item.lowStockThreshold ?? "",
    ]),
  ];

  return new NextResponse(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="inventory-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
