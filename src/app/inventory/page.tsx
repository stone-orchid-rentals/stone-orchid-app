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

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; view?: string }>;
}) {
  const { q, category, view } = await searchParams;
  const isGrid = view === "grid";
  const items = await prisma.item.findMany({
    where: {
      organizationId: DEFAULT_ORG_ID,
      active: true,
      ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
      ...(category ? { category } : {}),
    },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });
  const allCategories = await prisma.item.findMany({
    where: { organizationId: DEFAULT_ORG_ID, active: true },
    select: { category: true },
    distinct: ["category"],
    orderBy: { category: "asc" },
  });

  const start = toDateOnly(new Date());
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + LOW_STOCK_WINDOW_DAYS);

  const lowStockItems: { item: (typeof items)[number]; minAvailable: number }[] = [];
  const availableToday = new Map<string, number>();
  for (const item of items) {
    const bookedByDay = await getBookedQuantityByDay(item.id, start, end);
    const todayBooked = bookedByDay.get(start.toISOString().slice(0, 10)) ?? 0;
    availableToday.set(item.id, item.qtyTotal - todayBooked);

    if (item.lowStockThreshold == null) continue;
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

  const baseParams = new URLSearchParams();
  if (q) baseParams.set("q", q);
  if (category) baseParams.set("category", category);
  const tableParams = new URLSearchParams(baseParams);
  const gridParams = new URLSearchParams(baseParams);
  gridParams.set("view", "grid");

  return (
    <>
      <StaffNav />
    <main className="mx-auto max-w-4xl space-y-6 p-8">
      <div className="app-gradient-plum relative flex items-center justify-between overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
        <div className="relative">
          <h1 className="font-brand-heading text-3xl font-semibold">Inventory</h1>
          <p className="text-sm text-white/70">{items.length} active items</p>
        </div>
        <div className="relative flex items-center gap-3">
          <div className="flex overflow-hidden rounded-full bg-white/10 text-xs">
            <Link
              href={`/inventory${tableParams.size ? `?${tableParams}` : ""}`}
              className={`px-3 py-1.5 transition-colors ${!isGrid ? "bg-white text-brand-plum" : "text-white/70 hover:text-white"}`}
            >
              Table
            </Link>
            <Link
              href={`/inventory?${gridParams}`}
              className={`px-3 py-1.5 transition-colors ${isGrid ? "bg-white text-brand-plum" : "text-white/70 hover:text-white"}`}
            >
              Grid
            </Link>
          </div>
          <Link href="/inventory/bulk" className="text-sm text-white/70 transition-colors hover:text-white">
            Bulk tools
          </Link>
          <Link
            href="/inventory/new"
            className="rounded-full bg-white px-4 py-2 text-sm font-medium text-brand-plum shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg"
          >
            + Add item
          </Link>
        </div>
      </div>

      <form className="flex flex-wrap gap-2" action="/inventory">
        <input
          type="text"
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search items…"
          className="app-input flex-1 min-w-[200px] rounded-lg border border-brand-plum/15 px-3 py-2 text-sm"
        />
        <select
          name="category"
          defaultValue={category ?? ""}
          className="rounded-lg border border-brand-plum/15 px-3 py-2 text-sm"
        >
          <option value="">All categories</option>
          {allCategories.map((c) => (
            <option key={c.category ?? ""} value={c.category ?? ""}>
              {c.category}
            </option>
          ))}
        </select>
        <button type="submit" className="rounded-lg bg-brand-plum px-4 py-2 text-sm font-medium text-white">
          Search
        </button>
        {(q || category) && (
          <Link href="/inventory" className="self-center text-sm text-brand-plum underline">
            Clear
          </Link>
        )}
      </form>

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

      {isGrid ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {items.map((item) => {
            const avail = availableToday.get(item.id) ?? item.qtyTotal;
            const isLow = item.lowStockThreshold != null && avail <= item.lowStockThreshold;
            return (
              <div key={item.id} className="app-card-hover flex flex-col overflow-hidden rounded-xl border border-brand-plum/10 bg-white">
                <div className="aspect-square w-full bg-gradient-to-br from-brand-blush to-brand-gold-light/30">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.name} className="h-full w-full object-contain p-3" />
                  ) : (
                    <div className="h-full w-full" />
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-1 p-3 text-sm">
                  <p className="font-medium text-gray-800">{item.name}</p>
                  <p className="text-xs text-gray-500">{item.category}</p>
                  <p className={`text-xs font-medium ${avail <= 0 ? "text-red-600" : isLow ? "text-amber-600" : "text-green-700"}`}>
                    {avail} of {item.qtyTotal} available
                  </p>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="font-medium text-brand-plum">{item.dailyRate ? `$${item.dailyRate}/day` : "—"}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium shadow-sm ${CONDITION_STYLES[item.condition]}`}>
                      {CONDITION_LABELS[item.condition]}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <Link href={`/inventory/${item.id}`} className="text-brand-plum hover:underline">
                      Availability
                    </Link>
                    <Link href={`/inventory/${item.id}/edit`} className="text-brand-plum hover:underline">
                      Edit
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
      <div className="app-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gradient-to-r from-brand-blush to-brand-blush/40 text-left text-brand-plum">
            <tr>
              <th className="p-3"></th>
              <th className="p-3 font-semibold">Item</th>
              <th className="p-3 font-semibold">Category</th>
              <th className="p-3 font-semibold">Qty owned</th>
              <th className="p-3 font-semibold">Available now</th>
              <th className="p-3 font-semibold">Daily rate</th>
              <th className="p-3 font-semibold">Condition</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-plum/10">
            {items.map((item, i) => (
              <tr
                key={item.id}
                className={`transition-colors hover:bg-brand-blush/30 ${i % 2 === 1 ? "bg-brand-cream/40" : ""}`}
              >
                <td className="p-3">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-10 w-10 rounded-lg bg-brand-blush/30 object-contain shadow-sm ring-1 ring-brand-plum/10"
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-brand-blush to-brand-gold-light/40" />
                  )}
                </td>
                <td className="p-3 font-medium text-gray-800">{item.name}</td>
                <td className="p-3 text-gray-500">{item.category}</td>
                <td className="p-3">{item.qtyTotal}</td>
                <td className="p-3">
                  {(() => {
                    const avail = availableToday.get(item.id) ?? item.qtyTotal;
                    const isLow = item.lowStockThreshold != null && avail <= item.lowStockThreshold;
                    return (
                      <span
                        className={`font-medium ${
                          avail <= 0 ? "text-red-600" : isLow ? "text-amber-600" : "text-green-700"
                        }`}
                      >
                        {avail} of {item.qtyTotal}
                      </span>
                    );
                  })()}
                </td>
                <td className="p-3 font-medium text-brand-plum">{item.dailyRate ? `$${item.dailyRate}` : "—"}</td>
                <td className="p-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium shadow-sm ${CONDITION_STYLES[item.condition]}`}
                  >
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
      </div>
      )}
    </main>
    </>
  );
}
