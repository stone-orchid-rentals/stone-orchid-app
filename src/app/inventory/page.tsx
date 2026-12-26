export const dynamic = "force-dynamic";

import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { getBookedQuantityByDay, toDateOnly } from "@/lib/availability";
import { StaffNav } from "@/components/staff-nav";

const LOW_STOCK_WINDOW_DAYS = 14;

const CONDITION_LABELS: Record<string, string> = {
  GOOD: "Good",
  NEEDS_CLEANING: "Needs cleaning",
  NEEDS_REPAIR: "Needs repair",
  RETIRED: "Retired",
};

const CONDITION_STYLES: Record<string, string> = {
  GOOD: "bg-green-50 text-green-700",
  NEEDS_CLEANING: "bg-amber-50 text-amber-700",
  NEEDS_REPAIR: "bg-red-50 text-red-700",
  RETIRED: "bg-gray-100 text-gray-600",
};

export default async function InventoryPage() {
  const items = await prisma.item.findMany({
    where: { organizationId: DEFAULT_ORG_ID, active: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  const start = toDateOnly(new Date());
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + LOW_STOCK_WINDOW_DAYS);

  const lowStockItems: { item: (typeof items)[number]; minAvailable: number }[] = [];
  for (const item of items) {
    if (item.lowStockThreshold == null) continue;
    const bookedByDay = await getBookedQuantityByDay(item.id, start, end);
    const minAvailable = Math.min(
      ...Array.from({ length: LOW_STOCK_WINDOW_DAYS }, (_, i) => {
        const d = new Date(start);
        d.setUTCDate(d.getUTCDate() + i);
        const booked = bookedByDay.get(d.toISOString().slice(0, 10)) ?? 0;
        return item.qtyTotal - booked;
      })
    );
    if (minAvailable <= item.lowStockThreshold) {
      lowStockItems.push({ item, minAvailable });
    }
  }

  const needsAttention = items.filter((i) => i.condition === "NEEDS_CLEANING" || i.condition === "NEEDS_REPAIR");

  return (
    <>
      <StaffNav />
    <main className="mx-auto max-w-4xl p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-brand-heading text-3xl font-semibold text-brand-plum">Inventory</h1>
          <p className="text-sm text-gray-500">{items.length} active items</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/inventory/bulk" className="text-sm text-brand-plum/70 hover:text-brand-plum">
            Bulk tools
          </Link>
          <Link
            href="/inventory/new"
            className="rounded-full bg-brand-plum px-4 py-2 text-sm text-white hover:bg-brand-plum-light"
          >
            + Add item
          </Link>
        </div>
      </div>

      {(lowStockItems.length > 0 || needsAttention.length > 0) && (
        <div className="space-y-2">
          {lowStockItems.length > 0 && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
              <strong>Low stock (next {LOW_STOCK_WINDOW_DAYS} days):</strong>{" "}
              {lowStockItems.map(({ item, minAvailable }) => (
                <Link key={item.id} href={`/inventory/${item.id}`} className="mr-3 underline">
                  {item.name} ({minAvailable} left)
                </Link>
              ))}
            </div>
          )}
          {needsAttention.length > 0 && (
            <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">
              <strong>Needs attention:</strong>{" "}
              {needsAttention.map((item) => (
                <Link key={item.id} href={`/inventory/${item.id}`} className="mr-3 underline">
                  {item.name} ({CONDITION_LABELS[item.condition]})
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      <table className="w-full overflow-hidden rounded-xl border border-brand-plum/10 bg-white text-sm">
        <thead className="bg-brand-blush/40 text-left text-brand-plum">
          <tr>
            <th className="p-3"></th>
            <th className="p-3">Item</th>
            <th className="p-3">Category</th>
            <th className="p-3">Qty owned</th>
            <th className="p-3">Daily rate</th>
            <th className="p-3">Condition</th>
            <th className="p-3"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-brand-plum/10">
          {items.map((item) => (
            <tr key={item.id} className="transition-colors hover:bg-brand-blush/20">
              <td className="p-3">
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt={item.name} className="h-10 w-10 rounded-lg object-cover" />
                ) : (
                  <div className="h-10 w-10 rounded-lg bg-brand-blush" />
                )}
              </td>
              <td className="p-3 font-medium text-gray-800">{item.name}</td>
              <td className="p-3 text-gray-500">{item.category}</td>
              <td className="p-3">{item.qtyTotal}</td>
              <td className="p-3">{item.dailyRate ? `$${item.dailyRate}` : "—"}</td>
              <td className="p-3">
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${CONDITION_STYLES[item.condition]}`}>
                  {CONDITION_LABELS[item.condition]}
                </span>
              </td>
              <td className="p-3 whitespace-nowrap">
                <Link href={`/inventory/${item.id}`} className="text-brand-plum hover:underline">
                  Availability
                </Link>{" "}
                ·{" "}
                <Link href={`/inventory/${item.id}/edit`} className="text-brand-plum hover:underline">
                  Edit
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
    </>
  );
}
