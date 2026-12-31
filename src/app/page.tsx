import Link from "next/link";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { StaffNav } from "@/components/staff-nav";
import { computeDueReminders } from "@/lib/reminders";
import { BOOKING_STATUS_COLORS } from "@/lib/booking-status";
import { EmptyState } from "@/components/EmptyState";

const ATTENTION_LABEL: Record<string, string> = {
  CONTRACT_UNSIGNED: "Contract awaiting signature",
  PAYMENT_DUE: "Payment due soon",
  DELIVERY_UPCOMING: "Delivery due soon",
  RETURN_DUE: "Return overdue",
};

const STAT_ICON_PATHS: Record<string, string> = {
  dollar: "M12 3v18M8 8a3 3 0 013-3h2a3 3 0 010 6h-2a3 3 0 000 6h2a3 3 0 003-3",
  calendar: "M8 4v2M16 4v2M4 9h16M5 6h14a1 1 0 011 1v12a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1z",
  box: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4",
  clipboard: "M9 4h6a1 1 0 011 1v1H8V5a1 1 0 011-1zM7 6h10a1 1 0 011 1v12a1 1 0 01-1 1H7a1 1 0 01-1-1V7a1 1 0 011-1zM9 11h6M9 15h4",
};

function StatCard({ icon, value, label }: { icon: keyof typeof STAT_ICON_PATHS; value: string | number; label: string }) {
  return (
    <div className="app-card app-card-hover flex items-center gap-3 p-5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-blush text-brand-gold">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.75}>
          <path d={STAT_ICON_PATHS[icon]} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div>
        <div className="font-brand-heading text-2xl font-semibold leading-none text-brand-plum">{value}</div>
        <div className="mt-1.5 text-[11px] font-medium uppercase leading-tight tracking-wide text-brand-gold">{label}</div>
      </div>
    </div>
  );
}

const ATTENTION_ACCENT: Record<string, string> = {
  CONTRACT_UNSIGNED: "#c9a86a",
  PAYMENT_DUE: "#b8894f",
  DELIVERY_UPCOMING: "#7a8c6f",
  RETURN_DUE: "#9b4a3f",
};

export default async function Home() {
  await connection();
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

  const [itemCount, bookingCount, activeCount, upcoming, paidThisMonth, attention, readyPartnerBookings] = await Promise.all([
    prisma.item.count({ where: { organizationId: DEFAULT_ORG_ID, active: true } }),
    prisma.booking.count({ where: { organizationId: DEFAULT_ORG_ID } }),
    prisma.booking.count({
      where: { organizationId: DEFAULT_ORG_ID, status: { notIn: ["CANCELLED", "RETURNED"] } },
    }),
    prisma.booking.findMany({
      where: { organizationId: DEFAULT_ORG_ID, status: { not: "CANCELLED" } },
      orderBy: { startDate: "asc" },
      take: 5,
      include: { client: true },
    }),
    prisma.invoice.findMany({
      where: {
        booking: { organizationId: DEFAULT_ORG_ID },
        status: { in: ["PAID", "PARTIALLY_PAID"] },
        paidAt: { gte: monthStart },
      },
    }),
    computeDueReminders(now),
    prisma.partnerBooking.findMany({
      where: { organizationId: DEFAULT_ORG_ID, status: "FINAL", convertedProposalId: null },
      orderBy: { startDate: "asc" },
    }),
  ]);

  const revenueThisMonth = paidThisMonth.reduce((sum, inv) => sum + Number(inv.amountPaid), 0);

  const bookingAttention = attention.filter(
    (a): a is typeof a & { bookingId: string } => a.bookingId !== undefined,
  );
  const bookingIds = [...new Set(bookingAttention.map((a) => a.bookingId))];
  const attentionBookings = bookingIds.length
    ? await prisma.booking.findMany({
        where: { id: { in: bookingIds } },
        include: { client: true },
      })
    : [];
  const bookingById = new Map(attentionBookings.map((b) => [b.id, b]));

  return (
    <>
      <StaffNav />
    <main className="mx-auto max-w-3xl space-y-8 p-8">
      <div className="app-gradient-plum relative overflow-hidden rounded-2xl p-7 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <h1 className="relative font-brand-heading text-3xl font-semibold">Welcome back</h1>
        <p className="relative mt-1 text-white/70">Here&apos;s what&apos;s going on at Stone Orchid Rentals.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard icon="dollar" value={`$${revenueThisMonth.toFixed(0)}`} label="Revenue this month" />
        <StatCard icon="calendar" value={activeCount} label="Active bookings" />
        <StatCard icon="box" value={itemCount} label="Items in inventory" />
        <StatCard icon="clipboard" value={bookingCount} label="Bookings all-time" />
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/proposals"
          className="rounded-full bg-brand-plum px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-brand-plum/20 transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg hover:shadow-brand-plum/30"
        >
          + New proposal
        </Link>
        <Link
          href="/book"
          className="rounded-full border border-brand-plum/20 bg-white px-5 py-2.5 text-sm font-medium text-brand-plum transition-all hover:-translate-y-0.5 hover:border-brand-gold/40 hover:bg-brand-blush/40"
        >
          + New booking
        </Link>
        <Link
          href="/inventory/new"
          className="rounded-full border border-brand-plum/20 bg-white px-5 py-2.5 text-sm font-medium text-brand-plum transition-all hover:-translate-y-0.5 hover:border-brand-gold/40 hover:bg-brand-blush/40"
        >
          + Add inventory item
        </Link>
        <Link
          href="/dashboard"
          className="rounded-full border border-brand-plum/20 bg-white px-5 py-2.5 text-sm font-medium text-brand-plum transition-all hover:-translate-y-0.5 hover:border-brand-gold/40 hover:bg-brand-blush/40"
        >
          View pipeline
        </Link>
      </div>

      {bookingAttention.length > 0 && (
        <div>
          <h2 className="mb-3 font-brand-heading text-lg font-medium text-brand-plum">Needs your attention</h2>
          <ul className="app-card divide-y divide-brand-plum/10 overflow-hidden">
            {bookingAttention.map((a, i) => {
              const booking = bookingById.get(a.bookingId);
              return (
                <li key={`${a.bookingId}-${a.type}-${i}`} className="flex items-center justify-between p-4 transition-colors hover:bg-brand-blush/30">
                  <Link href={`/bookings/${a.bookingId}`} className="font-medium text-brand-plum hover:underline">
                    {booking?.eventName || booking?.client.name || "Booking"}
                  </Link>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
                    style={{ backgroundColor: ATTENTION_ACCENT[a.type] ?? "#4a2230" }}
                  >
                    {ATTENTION_LABEL[a.type] ?? a.type}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {readyPartnerBookings.length > 0 && (
        <div>
          <h2 className="mb-3 font-brand-heading text-lg font-medium text-brand-plum">G&amp;G Corner — ready to convert</h2>
          <ul className="app-card divide-y divide-brand-plum/10 overflow-hidden">
            {readyPartnerBookings.map((b) => (
              <li key={b.id} className="flex items-center justify-between p-4 transition-colors hover:bg-brand-blush/30">
                <Link href={`/partner/${b.id}`} className="font-medium text-brand-plum hover:underline">
                  {b.eventName || b.clientName}
                </Link>
                <span className="rounded-full bg-brand-gold px-2.5 py-0.5 text-xs font-medium text-white">
                  Final · {b.startDate.toISOString().slice(0, 10)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <h2 className="mb-3 font-brand-heading text-lg font-medium text-brand-plum">Upcoming bookings</h2>
        <ul className="app-card divide-y divide-brand-plum/10 overflow-hidden">
          {upcoming.length === 0 && (
            <li>
              <EmptyState
                icon={
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.75}>
                    <path
                      d="M8 4v2M16 4v2M4 9h16M6 6h12a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2z"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                }
                title="No upcoming bookings"
                hint="Send a proposal or create a booking to see it here."
              />
            </li>
          )}
          {upcoming.map((b) => (
            <li key={b.id} className="flex items-center justify-between p-4 transition-colors hover:bg-brand-blush/30">
              <Link href={`/bookings/${b.id}`} className="font-medium text-brand-plum hover:underline">
                {b.eventName || b.client.name}
              </Link>
              <span className="text-sm text-gray-500">
                {b.startDate.toISOString().slice(0, 10)} → {b.endDate.toISOString().slice(0, 10)}{" "}
                <span
                  className={`ml-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                    BOOKING_STATUS_COLORS[b.status] ?? "bg-brand-blush text-brand-plum"
                  }`}
                >
                  {b.status}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </main>
    </>
  );
}
