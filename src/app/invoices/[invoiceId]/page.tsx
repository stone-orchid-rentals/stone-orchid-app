import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { STRIPE_CONFIGURED } from "@/lib/stripe";
import { EMAIL_CONFIGURED } from "@/lib/email";
import {
  sendInvoice,
  startInvoicePayment,
  addManualLineItem,
  recordManualPayment,
} from "../../bookings/[bookingId]/invoice-actions";
import { StaffNav } from "@/components/staff-nav";

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ invoiceId: string }>;
}) {
  const { invoiceId } = await params;
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { lineItems: true, booking: { include: { client: true } } },
  });
  if (!invoice) notFound();

  const payLink = `/invoices/${invoice.id}/pay`;
  const balance = Number(invoice.amountDue) - Number(invoice.amountPaid);
  const canTakePayment = invoice.status === "SENT" || invoice.status === "PARTIALLY_PAID";

  return (
    <>
      <StaffNav />
      <main className="mx-auto max-w-2xl p-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Invoice</h1>
        <Link href={`/bookings/${invoice.bookingId}`} className="text-sm text-gray-500 hover:underline">
          ← Booking
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-medium">{invoice.status}</span>
        {invoice.status === "PAID" && invoice.paidAt && (
          <span className="text-sm text-gray-500">Paid on {invoice.paidAt.toISOString().slice(0, 10)}</span>
        )}
      </div>

      <div className="rounded-lg border p-4 text-sm space-y-1">
        <p>
          <span className="text-gray-500">Client:</span> {invoice.booking.client.name}
        </p>
        <p>
          <span className="text-gray-500">Event:</span> {invoice.booking.eventName || "—"}
        </p>
      </div>

      <table className="w-full text-sm border rounded-lg overflow-hidden">
        <thead className="bg-gray-50 text-left">
          <tr>
            <th className="p-3">Description</th>
            <th className="p-3">Qty</th>
            <th className="p-3">Unit</th>
            <th className="p-3">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {invoice.lineItems.map((li) => (
            <tr key={li.id}>
              <td className="p-3">{li.description}</td>
              <td className="p-3">{li.quantity}</td>
              <td className="p-3">${Number(li.unitAmount).toFixed(2)}</td>
              <td className="p-3">${(li.quantity * Number(li.unitAmount)).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td className="p-3" colSpan={3}>
              Amount due
            </td>
            <td className="p-3">${Number(invoice.amountDue).toFixed(2)}</td>
          </tr>
          {Number(invoice.amountPaid) > 0 && (
            <>
              <tr className="text-gray-500">
                <td className="p-3" colSpan={3}>
                  Paid so far
                </td>
                <td className="p-3">${Number(invoice.amountPaid).toFixed(2)}</td>
              </tr>
              <tr className="font-medium">
                <td className="p-3" colSpan={3}>
                  Balance remaining
                </td>
                <td className="p-3">${balance.toFixed(2)}</td>
              </tr>
            </>
          )}
        </tfoot>
      </table>

      {invoice.status === "DRAFT" && (
        <div className="rounded-lg border p-4 space-y-3">
          <h2 className="text-sm font-medium">Add a line item</h2>
          <form action={addManualLineItem.bind(null, invoice.id)} className="grid grid-cols-6 gap-2 text-sm">
            <input name="description" placeholder="Description (e.g. delivery fee)" className="col-span-3 rounded border p-2" />
            <input name="quantity" type="number" defaultValue={1} min={1} className="rounded border p-2" />
            <input name="unitAmount" type="number" step="0.01" placeholder="$ amount" className="rounded border p-2" />
            <button type="submit" className="rounded-lg bg-brand-plum px-3 py-2 text-white">
              Add
            </button>
          </form>
        </div>
      )}

      {invoice.status === "DRAFT" && (
        <form action={sendInvoice.bind(null, invoice.id)}>
          <button type="submit" className="rounded-lg bg-brand-plum px-4 py-2 text-white">
            Mark as sent to client
          </button>
        </form>
      )}

      {canTakePayment && (
        <>
          <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm space-y-2">
            <p>
              Client payment link: <Link href={payLink} className="font-mono text-brand-plum hover:underline">{payLink}</Link>
            </p>
            {EMAIL_CONFIGURED && invoice.booking.client.email ? (
              <p className="text-gray-500">
                Marking this as sent emails this link to {invoice.booking.client.email} automatically.
              </p>
            ) : (
              <p className="text-gray-500">
                {EMAIL_CONFIGURED
                  ? "This client has no email on file — copy this link to them manually."
                  : "No email provider configured yet — copy this link to the client manually (see README)."}
              </p>
            )}
            {!STRIPE_CONFIGURED && (
              <p className="text-amber-700">
                No Stripe test keys are configured yet, so this link uses a &quot;simulate payment&quot; stand-in
                instead of real Stripe Checkout. Set <code className="font-mono">STRIPE_SECRET_KEY</code> to switch
                to live Stripe test-mode payments.
              </p>
            )}
            <form action={startInvoicePayment.bind(null, invoice.id)}>
              <button type="submit" className="rounded-lg bg-brand-plum px-4 py-2 text-white">
                {STRIPE_CONFIGURED ? "Pay with Stripe (as client)" : "Go to payment page (as client)"}
              </button>
            </form>
          </div>

          <div className="rounded-lg border p-4 space-y-2">
            <h2 className="text-sm font-medium">Record a manual/offline payment</h2>
            <p className="text-xs text-gray-500">
              For a deposit, cash, or check payment received outside Stripe. Supports partial amounts — the
              invoice moves to PARTIALLY_PAID until the full balance is recorded.
            </p>
            <form action={recordManualPayment.bind(null, invoice.id)} className="flex gap-2">
              <input
                name="amount"
                type="number"
                step="0.01"
                placeholder={`$ amount (balance: $${balance.toFixed(2)})`}
                className="flex-1 rounded border p-2 text-sm"
              />
              <button type="submit" className="rounded-lg border px-4 py-2 text-sm">
                Record payment
              </button>
            </form>
          </div>
        </>
      )}
      </main>
    </>
  );
}
