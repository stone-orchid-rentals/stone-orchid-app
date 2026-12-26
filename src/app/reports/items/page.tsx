import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { StaffNav } from "@/components/staff-nav";

export const dynamic = "force-dynamic";

function rentalDays(start: Date, end: Date): number {
  const ms = end.getTime() - start.getTime();
  return Math.max(1, Math.round(ms / (1000 * 60 * 60 * 24)) + 1);
}

export default async function ItemReportsPage() {
  const items = await prisma.item.findMany({
    where: { organizationId: DEFAULT_ORG_ID },
    include: {
      bookingItems: {
        where: { booking: { status: { not: "CANCELLED" } } },
        include: { booking: true },
      },
    },
    orderBy: { name: "asc" },
  });

  const rows = items.map((item) => {
    const bookingCount = item.bookingItems.length;
    const quantityDays = item.bookingItems.reduce(
      (sum, bi) => sum + bi.quantity * rentalDays(bi.booking.startDate, bi.booking.endDate),
      0,
    );
    const rate = item.dailyRate ? Number(item.dailyRate) : 0;
    const revenue = item.bookingItems.reduce(
      (sum, bi) => sum + rate * bi.quantity * rentalDays(bi.booking.startDate, bi.booking.endDate),
      0,
    );
    return { item, bookingCount, quantityDays, revenue };
  });

  rows.sort((a, b) => b.revenue - a.revenue);

  const totalRevenue = rows.reduce((sum, r) => sum + r.revenue, 0);
  const neverBooked = rows.filter((r) => r.bookingCount === 0);

  return (
    <>
      <StaffNav />
      <main className="mx-auto max-w-4xl space-y-6 p-8">
        <div className="app-gradient-plum relative overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
          <h1 className="relative font-brand-heading text-2xl font-semibold">Item performance</h1>
          <p className="relative text-sm text-white/70">
            Estimated revenue based on quantity × daily rate × rental days, across all non-cancelled bookings.
          </p>
          <Link href="/reports/revenue" className="relative mt-2 inline-block text-sm text-white/70 underline hover:text-white">
            View revenue &amp; tax summary →
          </Link>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="app-card p-5 text-center">
            <div className="font-brand-heading text-2xl font-semibold text-brand-plum">${totalRevenue.toFixed(2)}</div>
            <div className="mt-1 text-xs font-medium uppercase tracking-wide text-brand-gold">Est. total revenue</div>
          </div>
          <div className="app-card p-5 text-center">
            <div className="font-brand-heading text-2xl font-semibold text-brand-plum">{items.length}</div>
            <div className="mt-1 text-xs font-medium uppercase tracking-wide text-brand-gold">Active items tracked</div>
          </div>
          <div className="app-card p-5 text-center">
            <div className="font-brand-heading text-2xl font-semibold text-brand-plum">{neverBooked.length}</div>
            <div className="mt-1 text-xs font-medium uppercase tracking-wide text-brand-gold">Never booked</div>
          </div>
        </div>

        <div>
          <h2 className="mb-2 font-brand-heading font-medium text-brand-plum">By estimated revenue</h2>
          <div className="app-card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gradient-to-r from-brand-blush to-brand-blush/40 text-left text-xs uppercase tracking-wide text-brand-plum/70">
                <tr>
                  <th className="p-3">Item</th>
                  <th className="p-3">Bookings</th>
                  <th className="p-3">Quantity-days booked</th>
                  <th className="p-3 text-right">Est. revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-plum/10">
                {rows.map((r, i) => (
                  <tr key={r.item.id} className={i % 2 === 1 ? "bg-brand-cream/40" : ""}>
                    <td className="p-3">
                      <Link href={`/inventory/${r.item.id}`} className="text-brand-plum hover:underline">
                        {r.item.name}
                      </Link>
                      {r.bookingCount === 0 && (
                        <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                          never booked
                        </span>
                      )}
                    </td>
                    <td className="p-3">{r.bookingCount}</td>
                    <td className="p-3">{r.quantityDays}</td>
                    <td className="p-3 text-right font-medium text-brand-plum">${r.revenue.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </>
  );
}
