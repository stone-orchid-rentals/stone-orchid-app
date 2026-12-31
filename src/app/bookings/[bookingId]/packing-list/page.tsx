import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { StaffNav } from "@/components/staff-nav";

export const dynamic = "force-dynamic";

export default async function PackingListPage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      client: true,
      items: {
        include: { item: true, unitAssignments: { include: { itemUnit: true } } },
        orderBy: { item: { category: "asc" } },
      },
    },
  });
  if (!booking) notFound();

  const groups = new Map<string, typeof booking.items>();
  for (const bi of booking.items) {
    const key = bi.item.storageLocation || "Unassigned storage";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(bi);
  }
  const sortedGroups = [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const totalPieces = booking.items.reduce((sum, bi) => sum + bi.quantity, 0);

  return (
    <>
      <StaffNav />
      <main className="mx-auto max-w-2xl space-y-6 p-8 print:p-0">
        <div className="app-gradient-plum relative flex items-center justify-between overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)] print:hidden">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
          <h1 className="relative font-brand-heading text-2xl font-semibold">Packing list</h1>
          <Link href={`/bookings/${booking.id}`} className="relative text-sm text-white/70 transition-colors hover:text-white">
            ← Back to booking
          </Link>
        </div>

        <div className="hidden print:block">
          <h1 className="text-2xl font-semibold">Packing list — {booking.eventName || "Booking"}</h1>
        </div>

        <div className="app-card space-y-1 p-5 text-sm print:border print:shadow-none">
          <p>
            <span className="text-gray-500">Client:</span> {booking.client.name}
          </p>
          <p>
            <span className="text-gray-500">Event:</span> {booking.eventName || "—"}
          </p>
          {booking.venue && (
            <p>
              <span className="text-gray-500">Venue:</span> {booking.venue}
            </p>
          )}
          <p>
            <span className="text-gray-500">Delivery date:</span> {booking.startDate.toISOString().slice(0, 10)}
          </p>
          <p>
            <span className="text-gray-500">Return date:</span> {booking.endDate.toISOString().slice(0, 10)}
          </p>
          <p>
            <span className="text-gray-500">Total pieces:</span> {totalPieces}
          </p>
        </div>

        {sortedGroups.length === 0 && <p className="text-sm text-gray-500">No items on this booking.</p>}

        {sortedGroups.map(([location, items]) => (
          <div key={location}>
            <h2 className="mb-2 font-brand-heading font-medium text-brand-plum print:text-black">{location}</h2>
            <ul className="app-card divide-y divide-brand-plum/10 overflow-hidden print:border print:shadow-none">
              {items.map((bi) => (
                <li key={bi.id} className="flex items-center justify-between p-3 text-sm">
                  <span className="flex items-center gap-2">
                    <span className="print:inline-block print:h-3 print:w-3 print:border print:border-black" aria-hidden />
                    {bi.item.name}
                    {bi.item.category && <span className="text-gray-400"> ({bi.item.category})</span>}
                    {bi.unitAssignments.length > 0 && (
                      <span className="text-xs text-brand-gold">
                        [{bi.unitAssignments.map((a) => a.itemUnit.tag).join(", ")}]
                      </span>
                    )}
                  </span>
                  <span className="font-medium text-brand-plum print:text-black">x{bi.quantity}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <button
          type="button"
          className="print:hidden rounded-full bg-brand-plum px-5 py-2.5 text-sm text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
          data-print-trigger
        >
          Print packing list
        </button>
        <script
          dangerouslySetInnerHTML={{
            __html: `document.querySelector('[data-print-trigger]')?.addEventListener('click', () => window.print());`,
          }}
        />
      </main>
    </>
  );
}
