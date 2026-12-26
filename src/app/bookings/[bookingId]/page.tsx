import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { generateContract } from "./contract-actions";
import { generateInvoice } from "./invoice-actions";
import { markDelivered, markReturned } from "./delivery-actions";
import { StaffNav } from "@/components/staff-nav";

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { client: true, items: { include: { item: true } } },
  });
  if (!booking) notFound();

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
      <main className="mx-auto max-w-2xl p-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{booking.eventName || "Booking"}</h1>
        <Link href="/bookings" className="text-sm text-gray-500 hover:underline">
          ← All bookings
        </Link>
      </div>

      <div className="rounded-lg border p-4 space-y-1 text-sm">
        <p>
          <span className="text-gray-500">Client:</span>{" "}
          <Link href={`/clients/${booking.client.id}`} className="hover:underline">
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
          <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-medium">{booking.status}</span>
        </p>
      </div>

      <div>
        <h2 className="mb-2 font-medium">Items</h2>
        <ul className="divide-y rounded-lg border">
          {booking.items.map((bi) => (
            <li key={bi.id} className="p-3 flex justify-between text-sm">
              <span>{bi.item.name}</span>
              <span className="text-gray-500">x{bi.quantity}</span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-medium">Contract</h2>
          {contracts.length === 0 && (
            <form action={generateContract.bind(null, booking.id)}>
              <button type="submit" className="rounded-lg bg-brand-plum px-3 py-1.5 text-sm text-white">
                Generate contract
              </button>
            </form>
          )}
        </div>
        {contracts.length === 0 && <p className="text-sm text-gray-500">No contract yet.</p>}
        <ul className="divide-y rounded-lg border">
          {contracts.map((c) => (
            <li key={c.id} className="p-3 flex justify-between text-sm">
              <Link href={`/contracts/${c.id}`} className="hover:underline">
                Contract created {c.createdAt.toISOString().slice(0, 10)}
              </Link>
              <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-medium">{c.status}</span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-medium">Invoice</h2>
          {invoices.length === 0 && (
            <form action={generateInvoice.bind(null, booking.id)}>
              <button type="submit" className="rounded-lg bg-brand-plum px-3 py-1.5 text-sm text-white">
                Generate invoice
              </button>
            </form>
          )}
        </div>
        {invoices.length === 0 && <p className="text-sm text-gray-500">No invoice yet.</p>}
        <ul className="divide-y rounded-lg border">
          {invoices.map((inv) => (
            <li key={inv.id} className="p-3 flex justify-between text-sm">
              <Link href={`/invoices/${inv.id}`} className="hover:underline">
                ${Number(inv.amountDue).toFixed(2)} invoice
              </Link>
              <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-medium">{inv.status}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-lg border p-4 space-y-3">
        <h2 className="font-medium">Delivery &amp; return</h2>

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
                className="w-full rounded border p-2 text-sm"
                rows={2}
              />
              <button type="submit" className="rounded-lg bg-brand-plum px-3 py-1.5 text-sm text-white">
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
                className="w-full rounded border p-2 text-sm"
                rows={2}
              />
              <button type="submit" className="rounded-lg bg-brand-plum px-3 py-1.5 text-sm text-white">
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
