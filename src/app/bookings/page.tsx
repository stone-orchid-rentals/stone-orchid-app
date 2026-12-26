export const dynamic = "force-dynamic";

import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { StaffNav } from "@/components/staff-nav";

export default async function BookingsPage() {
  const bookings = await prisma.booking.findMany({
    where: { organizationId: DEFAULT_ORG_ID },
    orderBy: { startDate: "desc" },
    include: { client: true },
  });

  return (
    <>
      <StaffNav />
    <main className="mx-auto max-w-3xl p-8 space-y-6">
      <div>
        <h1 className="font-brand-heading text-3xl font-semibold text-brand-plum">Bookings</h1>
        <p className="text-sm text-gray-500">{bookings.length} total</p>
      </div>

      <ul className="divide-y divide-brand-plum/10 rounded-xl border border-brand-plum/10 bg-white">
        {bookings.length === 0 && <li className="p-4 text-sm text-gray-500">No bookings yet.</li>}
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
                <span className="mt-1 inline-block rounded-full bg-brand-blush px-2 py-0.5 text-xs font-medium text-brand-plum">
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
