import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { StaffNav } from "@/components/staff-nav";
import { ReportsNav } from "@/components/ReportsNav";

export const dynamic = "force-dynamic";

function monthKey(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" });
}

export default async function TrendsReportPage() {
  const now = new Date();
  const start12 = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));

  const [bookings, invoices, clients] = await Promise.all([
    prisma.booking.findMany({
      where: { organizationId: DEFAULT_ORG_ID, status: { not: "CANCELLED" }, startDate: { gte: start12 } },
      select: { startDate: true },
    }),
    prisma.invoice.findMany({
      where: { booking: { organizationId: DEFAULT_ORG_ID }, status: { in: ["PAID", "PARTIALLY_PAID"] } },
      select: { amountPaid: true, booking: { select: { clientId: true, eventName: true, startDate: true, organizationId: true } } },
    }),
    prisma.client.findMany({
      where: { organizationId: DEFAULT_ORG_ID },
      include: { bookings: { include: { invoices: true } } },
    }),
  ]);

  // Seasonality: bookings per month by event start date (what wedding
  // demand actually looks like through the year), last 12 months.
  type MonthRow = { key: string; bookings: number };
  const months: MonthRow[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    months.push({ key: monthKey(d), bookings: 0 });
  }
  const monthIndex = new Map(months.map((m, i) => [m.key, i]));
  for (const b of bookings) {
    const idx = monthIndex.get(monthKey(b.startDate));
    if (idx !== undefined) months[idx].bookings += 1;
  }
  const maxBookings = Math.max(1, ...months.map((m) => m.bookings));

  // Top clients by lifetime value (repeat/VIP customers worth knowing).
  const clientRows = clients
    .map((c) => ({
      id: c.id,
      name: c.name,
      bookingCount: c.bookings.length,
      lifetimeValue: c.bookings.flatMap((b) => b.invoices).reduce((sum, inv) => sum + Number(inv.amountPaid), 0),
    }))
    .filter((c) => c.lifetimeValue > 0)
    .sort((a, b) => b.lifetimeValue - a.lifetimeValue)
    .slice(0, 10);

  const avgBookingValue = invoices.length
    ? invoices.reduce((sum, inv) => sum + Number(inv.amountPaid), 0) / new Set(invoices.map((i) => i.booking.clientId)).size
    : 0;

  return (
    <>
      <StaffNav />
      <main className="mx-auto max-w-3xl space-y-6 p-8">
        <div className="app-gradient-plum relative overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
          <h1 className="relative font-brand-heading text-2xl font-semibold">Trends</h1>
          <p className="relative text-sm text-white/70">Seasonality and your best clients, at a glance.</p>
        </div>

        <ReportsNav active="/reports/trends" />

        <div className="app-card p-5">
          <h2 className="mb-1 font-brand-heading font-medium text-brand-plum">Bookings by month</h2>
          <p className="mb-4 text-xs text-gray-500">By event date, last 12 months — spot your busy season.</p>
          <div className="flex h-40 items-end gap-2">
            {months.map((m) => (
              <div key={m.key} className="flex flex-1 flex-col items-center gap-1.5">
                <div className="flex h-32 w-full items-end">
                  <div
                    className="w-full rounded-t-md bg-gradient-to-t from-brand-plum to-brand-gold transition-all"
                    style={{ height: `${(m.bookings / maxBookings) * 100}%`, minHeight: m.bookings > 0 ? "4px" : "0" }}
                    title={`${m.bookings} booking${m.bookings === 1 ? "" : "s"}`}
                  />
                </div>
                <span className="text-[10px] text-gray-400">{monthLabel(m.key)}</span>
                <span className="text-[10px] font-medium text-brand-plum">{m.bookings}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="app-card p-5 text-center">
            <div className="font-brand-heading text-2xl font-semibold text-brand-plum">${avgBookingValue.toFixed(0)}</div>
            <div className="mt-1 text-xs font-medium uppercase tracking-wide text-brand-gold">Avg. lifetime value / client</div>
          </div>
          <div className="app-card p-5 text-center">
            <div className="font-brand-heading text-2xl font-semibold text-brand-plum">{clientRows.length}</div>
            <div className="mt-1 text-xs font-medium uppercase tracking-wide text-brand-gold">Paying clients</div>
          </div>
        </div>

        <div>
          <h2 className="mb-2 font-brand-heading font-medium text-brand-plum">Top clients by lifetime value</h2>
          <div className="app-card overflow-hidden">
            <ul className="divide-y divide-brand-plum/10">
              {clientRows.length === 0 && <li className="p-4 text-sm text-gray-400">No paid bookings yet.</li>}
              {clientRows.map((c, i) => (
                <li key={c.id} className="flex items-center justify-between p-3 text-sm">
                  <span className="flex items-center gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-blush text-xs font-semibold text-brand-gold">
                      {i + 1}
                    </span>
                    <Link href={`/clients/${c.id}`} className="font-medium text-brand-plum hover:underline">
                      {c.name}
                    </Link>
                    <span className="text-gray-400">
                      {c.bookingCount} {c.bookingCount === 1 ? "booking" : "bookings"}
                    </span>
                  </span>
                  <span className="font-medium text-brand-plum">${c.lifetimeValue.toFixed(2)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>
    </>
  );
}
