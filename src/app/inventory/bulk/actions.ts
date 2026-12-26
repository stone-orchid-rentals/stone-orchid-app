"use server";

import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { parseCsv } from "@/lib/csv";
import { redirect } from "next/navigation";

const VALID_CONDITIONS = new Set(["GOOD", "NEEDS_CLEANING", "NEEDS_REPAIR", "RETIRED"]);

/**
 * Bulk create/update items from a CSV (same columns as the export). Matches
 * existing items by name (case-insensitive) within the organization and
 * updates them in place; a name not already in inventory is created new.
 */
export async function importInventoryCsv(formData: FormData) {
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) {
    redirect("/inventory/bulk?error=no-file");
  }

  const text = await file.text();
  const rows = parseCsv(text);
  if (rows.length < 2) {
    redirect("/inventory/bulk?error=empty");
  }

  const header = rows[0].map((h) => h.trim());
  const col = (name: string) => header.indexOf(name);

  const existing = await prisma.item.findMany({ where: { organizationId: DEFAULT_ORG_ID } });
  const byName = new Map(existing.map((i) => [i.name.toLowerCase(), i]));

  let created = 0;
  let updated = 0;

  for (const row of rows.slice(1)) {
    const name = row[col("name")]?.trim();
    if (!name) continue;

    const conditionRaw = row[col("condition")]?.trim().toUpperCase();
    const condition = VALID_CONDITIONS.has(conditionRaw) ? conditionRaw : "GOOD";

    const data = {
      name,
      description: row[col("description")]?.trim() || null,
      category: row[col("category")]?.trim() || null,
      qtyTotal: parseInt(row[col("qtyTotal")] ?? "1", 10) || 1,
      dailyRate: row[col("dailyRate")] ? parseFloat(row[col("dailyRate")]) : null,
      dimensions: row[col("dimensions")]?.trim() || null,
      material: row[col("material")]?.trim() || null,
      storageLocation: row[col("storageLocation")]?.trim() || null,
      replacementCost: row[col("replacementCost")] ? parseFloat(row[col("replacementCost")]) : null,
      condition: condition as "GOOD" | "NEEDS_CLEANING" | "NEEDS_REPAIR" | "RETIRED",
      conditionNotes: row[col("conditionNotes")]?.trim() || null,
      lowStockThreshold: row[col("lowStockThreshold")] ? parseInt(row[col("lowStockThreshold")], 10) : null,
    };

    const match = byName.get(name.toLowerCase());
    if (match) {
      await prisma.item.update({ where: { id: match.id }, data });
      updated++;
    } else {
      await prisma.item.create({ data: { organizationId: DEFAULT_ORG_ID, ...data } });
      created++;
    }
  }

  redirect(`/inventory/bulk?success=1&created=${created}&updated=${updated}`);
}
