import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { generateContract } from "./contract-actions";
import { generateInvoice } from "./invoice-actions";
import { markDelivered, markReturned, recordItemReturn } from "./delivery-actions";
import { setDepositAmount, refundDeposit, forfeitDeposit } from "./deposit-actions";
import { setBookingItemUnits } from "./unit-actions";
import { StaffNav } from "@/components/staff-nav";
import { BOOKING_STATUS_COLORS } from "@/lib/booking-status";

export default async function BookingDetailPage({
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
        include: {
          item: { include: { images: { orderBy: { sortOrder: "asc" } }, units: { where: { active: true }, orderBy: { tag: "asc" } } } },
          unitAssignments: true,
        },
      },
    },
  });
  if (!booking) notFound();

  const canReconcile = booking.status === "DELIVERED" || booking.status === "RETURNED";
  const deductionTotal = booking.items.reduce((sum, bi) => {
    const cost = bi.item.replacementCost ? Number(bi.item.replacementCost) : 0;
    return sum + (bi.quantityMissing + bi.quantityDamaged) * cost;
  }, 0);

  const contracts = await prisma.contract.findMany({
    where: { bookingId },
    orderBy: { createdAt: "desc" },
  });

  const invoices = await prisma.invoice.findMany({
    where: { bookingId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <>
      <StaffNav />
      <main className="mx-auto max-w-2xl space-y-6 p-8">
      <div className="app-gradient-plum relative flex items-center justify-between overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
        <h1 className="relative font-brand-heading text-2xl font-semibold">{booking.eventName || "Booking"}</h1>
        <div className="relative flex items-center gap-4">
          <Link href={`/bookings/${booking.id}/packing-list`} className="text-sm text-white/70 transition-colors hover:text-white">
            Packing list
          </Link>
          <Link href="/bookings" className="text-sm text-white/70 transition-colors hover:text-white">
            ← All bookings
          </Link>
        </div>
      </div>

      <div className="app-card space-y-1.5 p-5 text-sm">
        <p>
          <span className="text-gray-500">Client:</span>{" "}
          <Link href={`/clients/${booking.client.id}`} className="font-medium text-brand-plum hover:underline">
            {booking.client.name}
          </Link>{" "}
          {booking.client.email && <span className="text-gray-400">({booking.client.email})</span>}
        </p>
        <p>
          <span className="text-gray-500">Dates:</span> {booking.startDate.toISOString().slice(0, 10)} →{" "}
          {booking.endDate.toISOString().slice(0, 10)}
        </p>
        {booking.venue && (
          <p>
            <span className="text-gray-500">Venue:</span> {booking.venue}
          </p>
        )}
        <p>
          <span className="text-gray-500">Status:</span>{" "}
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium shadow-sm ${
              BOOKING_STATUS_COLORS[booking.status] ?? "bg-brand-blush text-brand-plum"
            }`}
          >
            {booking.status}
          </span>
        </p>
      </div>

      <div className="app-card space-y-3 p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-brand-heading font-medium text-brand-plum">Security deposit</h2>
          {booking.depositAmount != null && (
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium shadow-sm ${
                booking.depositStatus === "REFUNDED"
                  ? "bg-green-100 text-green-700"
                  : booking.depositStatus === "FORFEITED"
                  ? "bg-red-100 text-red-700"
                  : "bg-brand-blush text-brand-plum"
              }`}
            >
              {booking.depositStatus}
            </span>
          )}
        </div>

        {booking.depositAmount != null ? (
          <div className="space-y-2 text-sm">
            <p>
              <span className="text-gray-500">Held:</span> ${Number(booking.depositAmount).toFixed(2)}
              {booking.depositPaidAt && (
                <span className="text-gray-400"> · since {booking.depositPaidAt.toISOString().slice(0, 10)}</span>
              )}
            </p>
            {booking.depositRefundedAt && (
              <p className="text-gray-500">Refunded {booking.depositRefundedAt.toISOString().slice(0, 10)}</p>
            )}
            {booking.depositStatus === "HELD" && (
              <div className="flex gap-2">
                <form action={refundDeposit.bind(null, booking.id)}>
                  <button
                    type="submit"
                    className="rounded-full border border-green-300 px-3.5 py-1.5 text-sm text-green-700 hover:bg-green-50"
                  >
                    Refund deposit
                  </button>
                </form>
                <form action={forfeitDeposit.bind(null, booking.id)}>
                  <button
                    type="submit"
                    className="rounded-full border border-red-300 px-3.5 py-1.5 text-sm text-red-700 hover:bg-red-50"
                  >
                    Forfeit (damage)
                  </button>
                </form>
              </div>
            )}
          </div>
        ) : (
          <form action={setDepositAmount.bind(null, booking.id)} className="flex items-center gap-2">
            <input
              name="depositAmount"
              type="number"
              step="0.01"
              min="0"
              placeholder="Deposit amount"
              className="w-40 rounded-lg border border-brand-plum/15 p-2 text-sm focus:border-brand-gold focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-brand-plum px-3.5 py-1.5 text-sm text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
            >
              Record deposit held
            </button>
          </form>
        )}
      </div>

      <div>
        <h2 className="mb-2 font-brand-heading font-medium text-brand-plum">Items</h2>
        <ul className="app-card divide-y divide-brand-plum/10 overflow-hidden">
          {booking.items.map((bi) => {
            const assignedIds = new Set(bi.unitAssignments.map((a) => a.itemUnitId));
            return (
              <li key={bi.id} className="p-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2.5">
                    {bi.item.images[0] ? (
                      <img src={bi.item.images[0].url} alt="" className="h-9 w-9 rounded-md bg-brand-blush/30 object-contain" />
                    ) : (
                      <span className="h-9 w-9 rounded-md bg-gradient-to-br from-brand-blush to-brand-gold-light/40" />
                    )}
                    {bi.item.name}
                  </span>
                  <span className="text-gray-500">x{bi.quantity}</span>
                </div>
                {bi.item.units.length > 0 && (
                  <details className="mt-2 ml-11">
                    <summary className="cursor-pointer text-xs text-brand-plum/70 hover:text-brand-plum">
                      {assignedIds.size > 0
                        ? `${assignedIds.size} specific unit${assignedIds.size === 1 ? "" : "s"} assigned`
                        : "Assign specific units"}
                    </summary>
                    <form action={setBookingItemUnits.bind(null, booking.id, bi.id)} className="mt-2 flex flex-wrap items-center gap-2">
                      {bi.item.units.map((unit) => (
                        <label
                          key={unit.id}
                          className="flex items-center gap-1.5 rounded-full border border-brand-plum/20 px-2.5 py-1 text-xs text-brand-plum"
                        >
                          <input type="checkbox" name="unitId" value={unit.id} defaultChecked={assignedIds.has(unit.id)} />
                          {unit.tag}
                        </label>
                      ))}
                      <button
                        type="submit"
                        className="rounded-full bg-brand-plum px-3 py-1 text-xs text-white hover:bg-brand-plum-light"
                      >
                        Save
                      </button>
                    </form>
                  </details>
                )}
                {canReconcile && (
                  <details className="mt-2 ml-11" open={bi.quantityReturned == null}>
                    <summary className="cursor-pointer text-xs text-brand-plum/70 hover:text-brand-plum">
                      {bi.quantityReturned != null
                        ? `Returned ${bi.quantityReturned}/${bi.quantity}${
                            bi.quantityMissing + bi.quantityDamaged > 0
                              ? ` · ${bi.quantityMissing} missing, ${bi.quantityDamaged} damaged`
                              : ""
                          }`
                        : "Record what came back"}
                    </summary>
                    <form
                      action={recordItemReturn.bind(null, booking.id, bi.id)}
                      className="mt-2 grid grid-cols-3 gap-2 text-xs"
                    >
                      <label className="space-y-1">
                        <span className="text-gray-500">Returned OK</span>
                        <input
                          name="quantityReturned"
                          type="number"
                          min="0"
                          max={bi.quantity}
                          defaultValue={bi.quantityReturned ?? bi.quantity}
                          className="w-full rounded-lg border border-brand-plum/15 p-1.5"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-gray-500">Missing</span>
                        <input
                          name="quantityMissing"
                          type="number"
                          min="0"
                          max={bi.quantity}
                          defaultValue={bi.quantityMissing}
                          className="w-full rounded-lg border border-brand-plum/15 p-1.5"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-gray-500">Damaged</span>
                        <input
                          name="quantityDamaged"
                          type="number"
                          min="0"
                          max={bi.quantity}
                          defaultValue={bi.quantityDamaged}
                          className="w-full rounded-lg border border-brand-plum/15 p-1.5"
                        />
                      </label>
                      <input
                        name="itemReturnNotes"
                        placeholder="Notes (optional)"
                        defaultValue={bi.returnNotes ?? ""}
                        className="col-span-2 rounded-lg border border-brand-plum/15 p-1.5"
                      />
                      <button type="submit" className="rounded-lg bg-brand-plum px-2 py-1.5 text-white hover:bg-brand-plum-light">
                        Save
                      </button>
                    </form>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
        {canReconcile && deductionTotal > 0 && (
          <p className="mt-2 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">
            Suggested deposit deduction for missing/damaged items: <strong>${deductionTotal.toFixed(2)}</strong>
          </p>
        )}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-brand-heading font-medium text-brand-plum">Contract</h2>
          {contracts.length === 0 && (
            <form action={generateContract.bind(null, booking.id)}>
              <button
                type="submit"
                className="rounded-full bg-brand-plum px-3.5 py-1.5 text-sm text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
              >
                Generate contract
              </button>
            </form>
          )}
        </div>
        {contracts.length === 0 && <p className="text-sm text-gray-500">No contract yet.</p>}
        <ul className="app-card divide-y divide-brand-plum/10 overflow-hidden">
          {contracts.map((c) => (
            <li key={c.id} className="flex justify-between p-3 text-sm">
              <Link href={`/contracts/${c.id}`} className="text-brand-plum hover:underline">
                Contract created {c.createdAt.toISOString().slice(0, 10)}
              </Link>
              <span className="rounded-full bg-brand-blush px-2 py-0.5 text-xs font-medium text-brand-plum">
                {c.status}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-brand-heading font-medium text-brand-plum">Invoice</h2>
          {invoices.length === 0 && (
            <form action={generateInvoice.bind(null, booking.id)}>
              <button
                type="submit"
                className="rounded-full bg-brand-plum px-3.5 py-1.5 text-sm text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
              >
                Generate invoice
              </button>
            </form>
          )}
        </div>
        {invoices.length === 0 && <p className="text-sm text-gray-500">No invoice yet.</p>}
        <ul className="app-card divide-y divide-brand-plum/10 overflow-hidden">
          {invoices.map((inv) => (
            <li key={inv.id} className="flex justify-between p-3 text-sm">
              <Link href={`/invoices/${inv.id}`} className="text-brand-plum hover:underline">
                ${Number(inv.amountDue).toFixed(2)} invoice
              </Link>
              <span className="rounded-full bg-brand-blush px-2 py-0.5 text-xs font-medium text-brand-plum">
                {inv.status}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="app-card space-y-3 p-5">
        <h2 className="font-brand-heading font-medium text-brand-plum">Delivery &amp; return</h2>

        {booking.deliveredAt ? (
          <p className="text-sm">
            <span className="text-gray-500">Delivered:</span> {booking.deliveredAt.toISOString().slice(0, 10)}
            {booking.deliveryNotes && <span className="block text-gray-500">{booking.deliveryNotes}</span>}
          </p>
        ) : (
          (booking.status === "PAID" || booking.status === "CONTRACT_SIGNED") && (
            <form action={markDelivered.bind(null, booking.id)} className="space-y-2">
              <textarea
                name="deliveryNotes"
                placeholder="Delivery notes (optional)"
                className="w-full rounded-lg border border-brand-plum/15 p-2 text-sm focus:border-brand-gold focus:outline-none"
                rows={2}
              />
              <button
                type="submit"
                className="rounded-full bg-brand-plum px-3.5 py-1.5 text-sm text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
              >
                Mark delivered
              </button>
            </form>
          )
        )}

        {booking.returnedAt ? (
          <p className="text-sm">
            <span className="text-gray-500">Returned:</span> {booking.returnedAt.toISOString().slice(0, 10)}
            {booking.returnNotes && <span className="block text-gray-500">{booking.returnNotes}</span>}
          </p>
        ) : (
          booking.status === "DELIVERED" && (
            <form action={markReturned.bind(null, booking.id)} className="space-y-2">
              <textarea
                name="returnNotes"
                placeholder="Return/condition notes (optional, e.g. damage)"
                className="w-full rounded-lg border border-brand-plum/15 p-2 text-sm focus:border-brand-gold focus:outline-none"
                rows={2}
              />
              <button
                type="submit"
                className="rounded-full bg-brand-plum px-3.5 py-1.5 text-sm text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
              >
                Mark returned
              </button>
            </form>
          )
        )}
      </div>
      </main>
    </>
  );
}
