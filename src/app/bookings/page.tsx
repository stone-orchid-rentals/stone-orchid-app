export const dynamic = "force-dynamic";

import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { StaffNav } from "@/components/staff-nav";
import { BOOKING_STATUS_COLORS } from "@/lib/booking-status";
import { EmptyState } from "@/components/EmptyState";

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const bookings = await prisma.booking.findMany({
    where: {
      organizationId: DEFAULT_ORG_ID,
      ...(q
        ? {
            OR: [
              { eventName: { contains: q, mode: "insensitive" } },
              { client: { name: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    orderBy: { startDate: "desc" },
    include: { client: true },
  });

  return (
    <>
      <StaffNav />
    <main className="mx-auto max-w-3xl space-y-6 p-8">
      <div className="app-gradient-plum relative overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
        <h1 className="relative font-brand-heading text-3xl font-semibold">Bookings</h1>
        <p className="relative text-sm text-white/70">{bookings.length} total</p>
      </div>

      <form className="flex gap-2" action="/bookings">
        <input
          type="text"
          name="q"
          defaultValue={q}
          placeholder="Search by event or client…"
          className="flex-1 rounded-lg border border-brand-plum/15 px-3 py-2 text-sm"
        />
        <button type="submit" className="rounded-lg bg-brand-plum px-4 py-2 text-sm font-medium text-white">
          Search
        </button>
        {q && (
          <Link href="/bookings" className="self-center text-sm text-brand-plum underline">
            Clear
          </Link>
        )}
      </form>

      <ul className="app-card divide-y divide-brand-plum/10 overflow-hidden">
        {bookings.length === 0 && (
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
              title="No bookings yet"
              hint="Bookings appear here once a proposal is accepted or you create one directly."
            />
          </li>
        )}
        {bookings.map((b) => (
          <li key={b.id}>
            <Link
              href={`/bookings/${b.id}`}
              className="flex items-center justify-between p-4 transition-colors hover:bg-brand-blush/30"
            >
              <div>
                <div className="font-medium text-gray-800">{b.eventName || "Booking"}</div>
                <div className="text-sm text-gray-500">{b.client.name}</div>
              </div>
              <div className="text-right text-sm">
                <div className="text-gray-500">
                  {b.startDate.toISOString().slice(0, 10)} → {b.endDate.toISOString().slice(0, 10)}
                </div>
                <span
                  className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium shadow-sm ${
                    BOOKING_STATUS_COLORS[b.status] ?? "bg-brand-blush text-brand-plum"
                  }`}
                >
                  {b.status.replace(/_/g, " ")}
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
    </>
  );
}
