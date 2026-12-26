import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  if (!stripe) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 501 });
  }

  const sig = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const body = await req.text();

  let event;
  try {
    event = webhookSecret && sig
      ? stripe.webhooks.constructEvent(body, sig, webhookSecret)
      : JSON.parse(body);
  } catch (err) {
    return NextResponse.json({ error: `Webhook error: ${err}` }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as { id: string; metadata?: { invoiceId?: string } };
    const invoiceId = session.metadata?.invoiceId;
    if (invoiceId) {
      const existing = await prisma.invoice.findUnique({ where: { id: invoiceId } });
      if (existing) {
        const invoice = await prisma.invoice.update({
          where: { id: invoiceId },
          data: {
            status: "PAID",
            amountPaid: existing.amountDue,
            paidAt: new Date(),
            stripePaymentIntentId: session.id,
          },
        });
        await prisma.booking.update({ where: { id: invoice.bookingId }, data: { status: "PAID" } });
      }
    }
  }

  return NextResponse.json({ received: true });
}
