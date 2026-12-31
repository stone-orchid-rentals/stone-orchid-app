import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { getMinAvailableQtyBulk } from "@/lib/availability";
import { PartnerItemsFieldset } from "../PartnerItemsFieldset";
import {
  updatePartnerBookingInfo,
  setPartnerBookingStatus,
  addPartnerBookingItem,
  updatePartnerBookingItemQuantity,
  removePartnerBookingItem,
  deletePartnerBooking,
  convertPartnerBooking,
} from "../actions";

export const dynamic = "force-dynamic";

export default async function PartnerBookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const booking = await prisma.partnerBooking.findUnique({
    where: { id },
    include: { items: { include: { item: true } }, convertedProposal: true },
  });
  if (!booking || booking.organizationId !== DEFAULT_ORG_ID) notFound();

  const catalog = await prisma.item.findMany({
    where: { organizationId: DEFAULT_ORG_ID, active: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  const availableByItemId = await getMinAvailableQtyBulk(
    catalog.map((i) => i.id),
    booking.startDate,
    booking.endDate,
    { excludePartnerBookingId: booking.id }
  );

  const holdExpired = booking.status === "TENTATIVE" && booking.holdExpiresAt != null && booking.holdExpiresAt < new Date();

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-8">
      <div className="app-gradient-plum relative flex items-center justify-between overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
        <h1 className="relative font-brand-heading text-2xl font-semibold">{booking.eventName || booking.clientName}</h1>
        <Link href="/partner" className="relative text-sm text-white/70 transition-colors hover:text-white">
          ← G&amp;G Corner
        </Link>
      </div>

      {holdExpired && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          This tentative hold expired on {booking.holdExpiresAt!.toISOString().slice(0, 10)} — its items no longer
          count against availability. Extend the date below or mark it Final to keep the hold.
        </div>
      )}

      <div className="flex items-center gap-2">
        <form action={setPartnerBookingStatus.bind(null, booking.id, "TENTATIVE")}>
          <button
            type="submit"
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
              booking.status === "TENTATIVE" ? "bg-brand-gold text-white" : "border border-brand-plum/20 text-brand-plum hover:bg-brand-blush/40"
            }`}
          >
            Tentative
          </button>
        </form>
        <form action={setPartnerBookingStatus.bind(null, booking.id, "FINAL")}>
          <button
            type="submit"
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
              booking.status === "FINAL" ? "bg-brand-plum text-white" : "border border-brand-plum/20 text-brand-plum hover:bg-brand-blush/40"
            }`}
          >
            Final
          </button>
        </form>

        {booking.convertedProposal && (
          <Link
            href={`/proposals/${booking.convertedProposal.id}`}
            className="ml-auto rounded-full bg-brand-plum/10 px-3.5 py-1.5 text-sm text-brand-plum hover:bg-brand-plum/20"
          >
            View converted proposal →
          </Link>
        )}
        {!booking.convertedProposal && booking.status === "FINAL" && (
          <form action={convertPartnerBooking.bind(null, booking.id)} className="ml-auto">
            <button
              type="submit"
              className="rounded-full bg-brand-plum px-3.5 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-brand-plum-light"
            >
              Convert to proposal →
            </button>
          </form>
        )}
      </div>

      <details className="app-card p-4 text-sm">
        <summary className="cursor-pointer font-medium text-brand-plum">
          Details · {booking.clientName} · {booking.startDate.toISOString().slice(0, 10)} → {booking.endDate.toISOString().slice(0, 10)}
        </summary>
        <form action={updatePartnerBookingInfo.bind(null, booking.id)} className="mt-3 space-y-2">
          <input name="clientName" defaultValue={booking.clientName} placeholder="Couple / client name" className="w-full rounded-lg border border-brand-plum/15 p-2 focus:border-brand-gold focus:outline-none" />
          <input name="eventName" defaultValue={booking.eventName ?? ""} placeholder="Event name" className="w-full rounded-lg border border-brand-plum/15 p-2 focus:border-brand-gold focus:outline-none" />
          <input name="venue" defaultValue={booking.venue ?? ""} placeholder="Venue" className="w-full rounded-lg border border-brand-plum/15 p-2 focus:border-brand-gold focus:outline-none" />
          <div className="flex gap-2">
            <input name="startDate" type="date" defaultValue={booking.startDate.toISOString().slice(0, 10)} className="flex-1 rounded-lg border border-brand-plum/15 p-2 focus:border-brand-gold focus:outline-none" />
            <input name="endDate" type="date" defaultValue={booking.endDate.toISOString().slice(0, 10)} className="flex-1 rounded-lg border border-brand-plum/15 p-2 focus:border-brand-gold focus:outline-none" />
          </div>
          <textarea
            name="pricingNotes"
            defaultValue={booking.pricingNotes ?? ""}
            placeholder="Pricing — what you're charging for this package"
            rows={2}
            className="w-full rounded-lg border border-brand-plum/15 p-2 focus:border-brand-gold focus:outline-none"
          />
          <textarea
            name="notes"
            defaultValue={booking.notes ?? ""}
            placeholder="Notes for Stone Orchid"
            rows={2}
            className="w-full rounded-lg border border-brand-plum/15 p-2 focus:border-brand-gold focus:outline-none"
          />
          <label className="block text-xs text-brand-plum/60">
            Tentative hold expires (blank = never expires)
            <input
              name="holdExpiresAt"
              type="date"
              defaultValue={booking.holdExpiresAt ? booking.holdExpiresAt.toISOString().slice(0, 10) : ""}
              className="mt-1 w-full rounded-lg border border-brand-plum/15 p-2 text-sm focus:border-brand-gold focus:outline-none"
            />
          </label>
          <button type="submit" className="rounded-full bg-brand-plum px-4 py-2 text-sm text-white hover:bg-brand-plum-light">
            Save details
          </button>
        </form>
        <form action={deletePartnerBooking.bind(null, booking.id)} className="mt-2">
          <button type="submit" className="text-xs text-red-500 hover:underline">
            Delete this wedding
          </button>
        </form>
      </details>

      <section className="app-card space-y-3 p-4">
        <h2 className="text-sm font-medium text-brand-plum">Items</h2>
        <ul className="divide-y divide-brand-plum/10">
          {booking.items.length === 0 && <li className="py-2 text-sm text-gray-400">No items yet.</li>}
          {booking.items.map((bi) => (
            <li key={bi.id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="flex min-w-0 items-center gap-2.5">
                {bi.item.imageUrl ? (
                  <img src={bi.item.imageUrl} alt="" className="h-9 w-9 flex-none rounded-md bg-brand-blush/30 object-contain" />
                ) : (
                  <span className="h-9 w-9 flex-none rounded-md bg-gradient-to-br from-brand-blush to-brand-gold-light/40" />
                )}
                <span className="truncate">{bi.item.name}</span>
              </span>
              <div className="flex flex-none items-center gap-2">
                <form action={updatePartnerBookingItemQuantity.bind(null, booking.id, bi.id)} className="flex items-center gap-1">
                  <input
                    name="quantity"
                    type="number"
                    min={1}
                    defaultValue={bi.quantity}
                    className="w-16 rounded-lg border border-brand-plum/20 p-1 text-right text-sm focus:border-brand-plum/50 focus:outline-none"
                  />
                  <button type="submit" className="text-xs text-brand-plum hover:underline">
                    Save
                  </button>
                </form>
                <form action={removePartnerBookingItem.bind(null, booking.id, bi.id)}>
                  <button type="submit" className="text-xs text-gray-400 hover:underline">
                    Remove
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>

        <form action={addPartnerBookingItem.bind(null, booking.id)}>
          <PartnerItemsFieldset
            items={catalog.map((item) => ({
              id: item.id,
              name: item.name,
              category: item.category,
              imageUrl: item.imageUrl,
              available: availableByItemId.get(item.id) ?? 0,
            }))}
          />
        </form>
      </section>
    </main>
  );
}
