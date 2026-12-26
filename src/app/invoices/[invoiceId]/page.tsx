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

const STATUS_STYLES: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-600",
  SENT: "bg-brand-blush text-brand-plum",
  PARTIALLY_PAID: "bg-amber-100 text-amber-800",
  PAID: "bg-green-100 text-green-700",
  VOID: "bg-gray-100 text-gray-500",
};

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
      <main className="mx-auto max-w-2xl space-y-6 p-8">
      <div className="app-gradient-plum relative flex items-center justify-between overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
        <h1 className="relative font-brand-heading text-2xl font-semibold">Invoice</h1>
        <Link href={`/bookings/${invoice.bookingId}`} className="relative text-sm text-white/70 transition-colors hover:text-white">
          ← Booking
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <span className={`rounded-full px-2.5 py-1 text-xs font-medium shadow-sm ${STATUS_STYLES[invoice.status]}`}>
          {invoice.status.replace(/_/g, " ")}
        </span>
        {invoice.status === "PAID" && invoice.paidAt && (
          <span className="text-sm text-gray-500">Paid on {invoice.paidAt.toISOString().slice(0, 10)}</span>
        )}
      </div>

      <div className="app-card space-y-1 p-5 text-sm">
        <p>
          <span className="text-gray-500">Client:</span>{" "}
          <span className="font-medium text-brand-plum">{invoice.booking.client.name}</span>
        </p>
        <p>
          <span className="text-gray-500">Event:</span> {invoice.booking.eventName || "—"}
        </p>
      </div>

      <div className="app-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gradient-to-r from-brand-blush to-brand-blush/40 text-left text-brand-plum">
            <tr>
              <th className="p-3 font-semibold">Description</th>
              <th className="p-3 font-semibold">Qty</th>
              <th className="p-3 font-semibold">Unit</th>
              <th className="p-3 font-semibold">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-plum/10">
            {invoice.lineItems.map((li) => (
              <tr key={li.id}>
                <td className="p-3">{li.description}</td>
                <td className="p-3">{li.quantity}</td>
                <td className="p-3">${Number(li.unitAmount).toFixed(2)}</td>
                <td className="p-3">${(li.quantity * Number(li.unitAmount)).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-brand-plum/10">
            <tr>
              <td className="p-3" colSpan={3}>
                Amount due
              </td>
              <td className="p-3 font-medium text-brand-plum">${Number(invoice.amountDue).toFixed(2)}</td>
            </tr>
            {Number(invoice.amountPaid) > 0 && (
              <>
                <tr className="text-gray-500">
                  <td className="p-3" colSpan={3}>
                    Paid so far
                  </td>
                  <td className="p-3">${Number(invoice.amountPaid).toFixed(2)}</td>
                </tr>
                <tr className="font-medium text-brand-plum">
                  <td className="p-3" colSpan={3}>
                    Balance remaining
                  </td>
                  <td className="p-3">${balance.toFixed(2)}</td>
                </tr>
              </>
            )}
          </tfoot>
        </table>
      </div>

      {invoice.status === "DRAFT" && (
        <div className="app-card space-y-3 p-5">
          <h2 className="font-brand-heading text-sm font-medium text-brand-plum">Add a line item</h2>
          <form action={addManualLineItem.bind(null, invoice.id)} className="grid grid-cols-6 gap-2 text-sm">
            <input
              name="description"
              placeholder="Description (e.g. delivery fee)"
              className="col-span-3 rounded-lg border border-brand-plum/15 p-2 focus:border-brand-gold focus:outline-none"
            />
            <input
              name="quantity"
              type="number"
              defaultValue={1}
              min={1}
              className="rounded-lg border border-brand-plum/15 p-2 focus:border-brand-gold focus:outline-none"
            />
            <input
              name="unitAmount"
              type="number"
              step="0.01"
              placeholder="$ amount"
              className="rounded-lg border border-brand-plum/15 p-2 focus:border-brand-gold focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-brand-plum px-3 py-2 text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
            >
              Add
            </button>
          </form>
        </div>
      )}

      {invoice.status === "DRAFT" && (
        <form action={sendInvoice.bind(null, invoice.id)}>
          <button
            type="submit"
            className="rounded-full bg-brand-plum px-5 py-2.5 text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
          >
            Send to client
          </button>
        </form>
      )}

      {canTakePayment && (
        <>
          <div className="app-card space-y-2 border-l-4 border-l-brand-gold p-5 text-sm">
            <p>
              Client payment link:{" "}
              <Link href={payLink} className="font-mono text-brand-plum hover:underline">
                {payLink}
              </Link>
            </p>
            {EMAIL_CONFIGURED && invoice.booking.client.email ? (
              <p className="text-gray-500">
                Sending this emails the branded invoice + payment link to {invoice.booking.client.email}.
              </p>
            ) : (
              <p className="text-amber-700">
                {EMAIL_CONFIGURED
                  ? "This client has no email on file — copy this link to them manually."
                  : "No email provider configured yet — this invoice won't actually be emailed. Copy the link above to the client manually, or set RESEND_API_KEY (see README)."}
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
              <button
                type="submit"
                className="rounded-full bg-brand-plum px-4 py-2 text-sm text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
              >
                {STRIPE_CONFIGURED ? "Pay with Stripe (as client)" : "Go to payment page (as client)"}
              </button>
            </form>
          </div>

          <div className="app-card space-y-2 p-5">
            <h2 className="font-brand-heading text-sm font-medium text-brand-plum">Record a manual/offline payment</h2>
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
                className="flex-1 rounded-lg border border-brand-plum/15 p-2 text-sm focus:border-brand-gold focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-full border border-brand-plum/20 px-4 py-2 text-sm text-brand-plum hover:bg-brand-blush/40"
              >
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
