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
    <main className="mx-auto max-w-3xl p-8 space-y-8">
      <div>
        <h1 className="font-brand-heading text-3xl font-semibold text-brand-plum">Welcome back</h1>
        <p className="text-gray-500">Here&apos;s what&apos;s going on at Stone Orchid Rentals.</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-xl border border-brand-plum/10 bg-white p-4 text-center">
          <div className="font-brand-heading text-2xl font-semibold text-brand-plum">{activeCount}</div>
          <div className="text-xs text-gray-500">Active bookings</div>
        </div>
        <div className="rounded-xl border border-brand-plum/10 bg-white p-4 text-center">
          <div className="font-brand-heading text-2xl font-semibold text-brand-plum">{itemCount}</div>
          <div className="text-xs text-gray-500">Items in inventory</div>
        </div>
        <div className="rounded-xl border border-brand-plum/10 bg-white p-4 text-center">
          <div className="font-brand-heading text-2xl font-semibold text-brand-plum">{bookingCount}</div>
          <div className="text-xs text-gray-500">Bookings all-time</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/book" className="rounded-full bg-brand-plum px-5 py-2 text-sm text-white hover:bg-brand-plum-light">
          + New booking
        </Link>
        <Link
          href="/inventory/new"
          className="rounded-full border border-brand-plum/20 px-5 py-2 text-sm text-brand-plum hover:bg-brand-blush/40"
        >
          + Add inventory item
        </Link>
        <Link
          href="/dashboard"
          className="rounded-full border border-brand-plum/20 px-5 py-2 text-sm text-brand-plum hover:bg-brand-blush/40"
        >
          View pipeline
        </Link>
      </div>

      <div>
        <h2 className="mb-2 font-brand-heading text-lg font-medium text-brand-plum">Upcoming bookings</h2>
        <ul className="divide-y rounded-xl border border-brand-plum/10 bg-white">
          {upcoming.length === 0 && <li className="p-3 text-gray-500">No bookings yet.</li>}
          {upcoming.map((b) => (
            <li key={b.id} className="p-3 flex justify-between">
              <Link href={`/bookings/${b.id}`} className="hover:underline">
                {b.eventName || b.client.name}
              </Link>
              <span className="text-sm text-gray-500">
                {b.startDate.toISOString().slice(0, 10)} → {b.endDate.toISOString().slice(0, 10)} · {b.status}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </main>
    </>
  );
}
