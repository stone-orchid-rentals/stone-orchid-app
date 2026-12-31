import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getBookedQuantityByDay, toDateOnly } from "@/lib/availability";
import { StaffNav } from "@/components/staff-nav";
import { ItemUnits } from "./ItemUnits";

const DAYS_AHEAD = 90;

export default async function ItemAvailabilityPage({
  params,
}: {
  params: Promise<{ itemId: string }>;
}) {
  const { itemId } = await params;
  const item = await prisma.item.findUnique({ where: { id: itemId } });
  if (!item) notFound();

  const units = await prisma.itemUnit.findMany({
    where: { itemId, active: true },
    orderBy: { tag: "asc" },
  });

  const start = toDateOnly(new Date());
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + DAYS_AHEAD);

  const bookedByDay = await getBookedQuantityByDay(itemId, start, end);

  // Group days into months for a simple calendar-grid rendering.
  const months = new Map<string, { label: string; days: { date: Date; available: number }[] }>();
  const cur = new Date(start);
  while (cur <= end) {
    const monthKey = `${cur.getUTCFullYear()}-${cur.getUTCMonth()}`;
    const booked = bookedByDay.get(cur.toISOString().slice(0, 10)) ?? 0;
    const available = item.qtyTotal - booked;
    if (!months.has(monthKey)) {
      months.set(monthKey, {
        label: cur.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }),
        days: [],
      });
    }
    months.get(monthKey)!.days.push({ date: new Date(cur), available });
    cur.setUTCDate(cur.getUTCDate() + 1);
  }

  return (
    <>
      <StaffNav />
      <main className="mx-auto max-w-4xl space-y-6 p-8">
      <div className="app-gradient-plum relative flex items-center justify-between overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
        <div className="relative flex items-center gap-4">
          {item.imageUrl && (
            <img
              src={item.imageUrl}
              alt={item.name}
              className="h-16 w-16 rounded-lg bg-white/10 object-contain shadow-md ring-2 ring-white/20"
            />
          )}
          <div>
            <h1 className="font-brand-heading text-2xl font-semibold">{item.name}</h1>
            <p className="text-white/70">
              {item.qtyTotal} owned · {item.dailyRate ? `$${item.dailyRate}/day` : "no rate set"}
            </p>
          </div>
        </div>
        <div className="relative flex gap-3">
          <Link href={`/inventory/${item.id}/edit`} className="text-sm text-white/70 transition-colors hover:text-white">
            Edit
          </Link>
          <Link href="/inventory" className="text-sm text-white/70 transition-colors hover:text-white">
            ← Inventory
          </Link>
        </div>
      </div>

      {(item.description || item.dimensions || item.material || item.storageLocation || item.replacementCost || item.conditionNotes) && (
        <div className="app-card grid gap-x-6 gap-y-1 p-4 text-sm sm:grid-cols-2">
          {item.description && <p className="sm:col-span-2 text-gray-700">{item.description}</p>}
          {item.dimensions && <p><span className="text-gray-500">Dimensions:</span> {item.dimensions}</p>}
          {item.material && <p><span className="text-gray-500">Material:</span> {item.material}</p>}
          {item.storageLocation && <p><span className="text-gray-500">Storage:</span> {item.storageLocation}</p>}
          {item.replacementCost && <p><span className="text-gray-500">Replacement cost:</span> ${item.replacementCost.toString()}</p>}
          {item.condition !== "GOOD" && (
            <p className="sm:col-span-2 text-amber-700">
              Condition: {item.condition.replace("_", " ").toLowerCase()}
              {item.conditionNotes && ` — ${item.conditionNotes}`}
            </p>
          )}
        </div>
      )}

      <p className="text-sm text-gray-500">
        Showing availability for the next {DAYS_AHEAD} days. A day is full when the quantity already booked
        equals or exceeds the amount owned.
      </p>

      <div className="grid gap-6 sm:grid-cols-2">
        {[...months.entries()].map(([key, month]) => (
          <div key={key} className="app-card p-4">
            <h2 className="mb-2 font-brand-heading font-medium text-brand-plum">{month.label}</h2>
            <div className="grid grid-cols-7 gap-1 text-center text-xs">
              {month.days.map((d) => {
                const full = d.available <= 0;
                const low = !full && d.available < item.qtyTotal * 0.25;
                return (
                  <div
                    key={d.date.toISOString()}
                    title={`${d.available} available`}
                    className={`rounded p-1.5 ${
                      full
                        ? "bg-red-100 text-red-700"
                        : low
                        ? "bg-amber-100 text-amber-800"
                        : "bg-green-50 text-green-800"
                    }`}
                  >
                    {d.date.getUTCDate()}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-4 text-xs text-gray-500">
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-green-50 border inline-block" /> Available</span>
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-amber-100 inline-block" /> Low</span>
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-red-100 inline-block" /> Fully booked</span>
      </div>

      <Link
        href={`/book?itemId=${item.id}`}
        className="inline-block rounded-full bg-brand-plum px-5 py-2.5 text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
      >
        Book this item
      </Link>

      <ItemUnits itemId={item.id} units={units} />
      </main>
    </>
  );
}
