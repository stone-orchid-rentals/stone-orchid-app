import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { STRIPE_CONFIGURED } from "@/lib/stripe";
import { simulatePayment, startInvoicePayment } from "../../../bookings/[bookingId]/invoice-actions";
import { ClientBrandShell, BrandHeading, brandButtonClass, brandCardClass } from "@/components/client-brand";
import { ClientJourney } from "@/components/ClientJourney";

// Client-facing payment page. With STRIPE_SECRET_KEY configured, the "Pay"
// button here creates a real Stripe Checkout session and sends the client
// there; this page itself always stays reachable (and un-authenticated) so
// an emailed link never strands a client at the staff login gate.
export default async function PayInvoicePage({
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

  const firstName = invoice.booking.client.name?.split(/[\s&,]+/)[0] || invoice.booking.client.name;

  if (invoice.status === "PAID") {
    return (
      <ClientBrandShell>
        <div className="space-y-5 text-center">
          <ClientJourney current="Event day" />
          <BrandHeading>Already Paid</BrandHeading>
          <p className="text-brand-plum/70">This invoice was paid on {invoice.paidAt?.toISOString().slice(0, 10)}.</p>
        </div>
      </ClientBrandShell>
    );
  }

  const balance = Number(invoice.amountDue) - Number(invoice.amountPaid);

  return (
    <ClientBrandShell>
      <div className="space-y-5">
        <ClientJourney current="Payment" />
        <div className="space-y-2 text-center">
          <p className="font-brand-heading text-lg text-brand-gold">Hi {firstName},</p>
          <BrandHeading>Pay Invoice</BrandHeading>
          <p className="text-sm text-brand-plum/70">
            {invoice.booking.eventName || "Your booking"}
          </p>
        </div>
      </div>

      <div className={`mt-6 text-sm ${brandCardClass}`}>
        {invoice.lineItems.map((li) => (
          <div key={li.id} className="flex justify-between py-1">
            <span>{li.description}</span>
            <span>${(li.quantity * Number(li.unitAmount)).toFixed(2)}</span>
          </div>
        ))}
        {Number(invoice.amountPaid) > 0 && (
          <div className="flex justify-between py-1 text-brand-plum/60">
            <span>Already paid</span>
            <span>-${Number(invoice.amountPaid).toFixed(2)}</span>
          </div>
        )}
        <div className="mt-2 flex justify-between border-t border-brand-plum/10 pt-2 font-medium">
          <span>Balance due</span>
          <span>${balance.toFixed(2)}</span>
        </div>
      </div>

      {STRIPE_CONFIGURED ? (
        <form action={startInvoicePayment.bind(null, invoice.id)} className="mt-6">
          <button type="submit" className={`${brandButtonClass} w-full`}>
            Pay ${balance.toFixed(2)}
          </button>
        </form>
      ) : (
        <>
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            Stripe test keys aren&apos;t configured in this environment, so this is a stand-in for the real Stripe
            Checkout page. Clicking below simulates a successful test payment the same way a real Stripe webhook would.
          </div>

          <form action={simulatePayment.bind(null, invoice.id)} className="mt-6">
            <button type="submit" className={`${brandButtonClass} w-full`}>
              Simulate Successful Payment
            </button>
          </form>
        </>
      )}
    </ClientBrandShell>
  );
}
