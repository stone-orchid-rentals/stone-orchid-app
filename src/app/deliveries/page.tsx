export const dynamic = "force-dynamic";

import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { StaffNav } from "@/components/staff-nav";
import { toDateOnly } from "@/lib/availability";
import { BOOKING_STATUS_COLORS } from "@/lib/booking-status";
import { EmptyState } from "@/components/EmptyState";

const TRUCK_ICON = (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.75}>
    <path
      d="M3 7h10v8H3V7zM13 10h4l3 3v2h-7v-5zM6 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM16.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function formatDay(date: Date): string {
  return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
}

export default async function DeliveriesPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date: dateParam } = await searchParams;
  const day = dateParam ? toDateOnly(dateParam) : toDateOnly(new Date().toISOString().slice(0, 10));
  const prevDay = addDays(day, -1).toISOString().slice(0, 10);
  const nextDay = addDays(day, 1).toISOString().slice(0, 10);

  const activeStatuses = ["CONTRACT_SENT", "CONTRACT_SIGNED", "PAID", "DELIVERED"] as const;

  const weekStart = toDateOnly(new Date().toISOString().slice(0, 10));
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekBookings = await prisma.booking.findMany({
    where: {
      organizationId: DEFAULT_ORG_ID,
      status: { in: [...activeStatuses] },
      OR: [
        { startDate: { gte: weekDays[0], lte: weekDays[6] } },
        { endDate: { gte: weekDays[0], lte: weekDays[6] } },
      ],
    },
    select: { startDate: true, endDate: true },
  });
  const weekCounts = weekDays.map((d) => {
    const key = d.toISOString().slice(0, 10);
    const out = weekBookings.filter((b) => b.startDate.toISOString().slice(0, 10) === key).length;
    const back = weekBookings.filter((b) => b.endDate.toISOString().slice(0, 10) === key).length;
    return { date: key, out, back };
  });

  const [deliveries, returns] = await Promise.all([
    prisma.booking.findMany({
      where: { organizationId: DEFAULT_ORG_ID, startDate: day, status: { in: [...activeStatuses] } },
      include: { client: true, items: { include: { item: true } } },
      orderBy: { eventName: "asc" },
    }),
    prisma.booking.findMany({
      where: { organizationId: DEFAULT_ORG_ID, endDate: day, status: { in: [...activeStatuses] } },
      include: { client: true, items: { include: { item: true } } },
      orderBy: { eventName: "asc" },
    }),
  ]);

  function Row({ booking }: { booking: (typeof deliveries)[number] }) {
    const pieces = booking.items.reduce((sum, bi) => sum + bi.quantity, 0);
    const colors = BOOKING_STATUS_COLORS[booking.status] ?? "bg-brand-blush text-brand-plum";
    return (
      <li className="flex items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="font-brand-heading font-medium text-brand-plum">
            {booking.eventName || booking.client.name}
          </p>
          <p className="truncate text-sm text-gray-500">
            {booking.client.name}
            {booking.venue ? ` · ${booking.venue}` : ""}
          </p>
        </div>
        <div className="flex flex-none items-center gap-3">
          <span className="text-sm text-gray-500">
            {pieces} piece{pieces === 1 ? "" : "s"}
          </span>
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${colors}`}>{booking.status}</span>
          <Link
            href={`/bookings/${booking.id}/packing-list`}
            className="rounded-full border border-brand-plum/20 px-3 py-1.5 text-xs font-medium text-brand-plum transition-colors hover:bg-brand-blush/40"
          >
            Packing list
          </Link>
        </div>
      </li>
    );
  }

  return (
    <>
      <StaffNav />
      <main className="mx-auto max-w-3xl space-y-6 p-8">
        <div className="app-gradient-plum relative flex items-center justify-between overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
          <div className="relative">
            <h1 className="font-brand-heading text-2xl font-semibold">Delivery &amp; pickup day</h1>
            <p className="text-sm text-white/70">{formatDay(day)}</p>
          </div>
          <div className="relative flex items-center gap-2">
            <Link
              href={`/deliveries?date=${prevDay}`}
              className="rounded-full bg-white/10 px-3 py-1.5 text-sm text-white/80 transition-colors hover:bg-white/20 hover:text-white"
            >
              ← Prev
            </Link>
            <Link
              href="/deliveries"
              className="rounded-full bg-white/10 px-3 py-1.5 text-sm text-white/80 transition-colors hover:bg-white/20 hover:text-white"
            >
              Today
            </Link>
            <Link
              href={`/deliveries?date=${nextDay}`}
              className="rounded-full bg-white/10 px-3 py-1.5 text-sm text-white/80 transition-colors hover:bg-white/20 hover:text-white"
            >
              Next →
            </Link>
          </div>
        </div>

        <div className="app-card flex flex-wrap gap-2 overflow-hidden p-4">
          {weekCounts.map((wc) => (
            <Link
              key={wc.date}
              href={`/deliveries?date=${wc.date}`}
              className={`flex-1 min-w-[90px] rounded-lg border px-2 py-2 text-center text-xs transition-colors ${
                wc.date === day.toISOString().slice(0, 10)
                  ? "border-brand-plum bg-brand-blush/50"
                  : "border-brand-plum/10 hover:bg-brand-blush/20"
              }`}
            >
              <div className="font-medium text-brand-plum">
                {new Date(wc.date + "T00:00:00Z").toLocaleDateString("en-US", { weekday: "short", day: "numeric", timeZone: "UTC" })}
              </div>
              <div className="mt-1 text-gray-500">
                {wc.out > 0 && <span>{wc.out} out</span>}
                {wc.out > 0 && wc.back > 0 && " · "}
                {wc.back > 0 && <span>{wc.back} back</span>}
                {wc.out === 0 && wc.back === 0 && <span>—</span>}
              </div>
            </Link>
          ))}
        </div>

        <div>
          <h2 className="mb-2 flex items-center gap-2 font-brand-heading font-medium text-brand-plum">
            Deliveries
            <span className="rounded-full bg-brand-blush px-2 py-0.5 text-xs font-medium text-brand-plum">
              {deliveries.length}
            </span>
          </h2>
          <div className="app-card overflow-hidden">
            {deliveries.length === 0 ? (
              <EmptyState icon={TRUCK_ICON} title="No deliveries scheduled" hint="Nothing going out on this day." />
            ) : (
              <ul className="divide-y divide-brand-plum/10">
                {deliveries.map((b) => (
                  <Row key={b.id} booking={b} />
                ))}
              </ul>
            )}
          </div>
        </div>

        <div>
          <h2 className="mb-2 flex items-center gap-2 font-brand-heading font-medium text-brand-plum">
            Pickups / returns
            <span className="rounded-full bg-brand-blush px-2 py-0.5 text-xs font-medium text-brand-plum">
              {returns.length}
            </span>
          </h2>
          <div className="app-card overflow-hidden">
            {returns.length === 0 ? (
              <EmptyState icon={TRUCK_ICON} title="No pickups scheduled" hint="Nothing coming back on this day." />
            ) : (
              <ul className="divide-y divide-brand-plum/10">
                {returns.map((b) => (
                  <Row key={b.id} booking={b} />
                ))}
              </ul>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
