import Link from "next/link";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { StaffNav } from "@/components/staff-nav";

export default async function Home() {
  await connection();
  const [itemCount, bookingCount, activeCount, upcoming] = await Promise.all([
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
  ]);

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

      <div className="grid grid-cols-3 gap-4">
        <div className="app-card app-card-hover p-5 text-center">
          <div className="font-brand-heading text-3xl font-semibold text-brand-plum">{activeCount}</div>
          <div className="mt-1 text-xs font-medium uppercase tracking-wide text-brand-gold">Active bookings</div>
        </div>
        <div className="app-card app-card-hover p-5 text-center">
          <div className="font-brand-heading text-3xl font-semibold text-brand-plum">{itemCount}</div>
          <div className="mt-1 text-xs font-medium uppercase tracking-wide text-brand-gold">Items in inventory</div>
        </div>
        <div className="app-card app-card-hover p-5 text-center">
          <div className="font-brand-heading text-3xl font-semibold text-brand-plum">{bookingCount}</div>
          <div className="mt-1 text-xs font-medium uppercase tracking-wide text-brand-gold">Bookings all-time</div>
        </div>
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

      <div>
        <h2 className="mb-3 font-brand-heading text-lg font-medium text-brand-plum">Upcoming bookings</h2>
        <ul className="app-card divide-y divide-brand-plum/10 overflow-hidden">
          {upcoming.length === 0 && <li className="p-4 text-gray-500">No bookings yet.</li>}
          {upcoming.map((b) => (
            <li key={b.id} className="flex items-center justify-between p-4 transition-colors hover:bg-brand-blush/30">
              <Link href={`/bookings/${b.id}`} className="font-medium text-brand-plum hover:underline">
                {b.eventName || b.client.name}
              </Link>
              <span className="text-sm text-gray-500">
                {b.startDate.toISOString().slice(0, 10)} → {b.endDate.toISOString().slice(0, 10)}{" "}
                <span className="ml-1 rounded-full bg-brand-blush px-2 py-0.5 text-xs font-medium text-brand-plum">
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
