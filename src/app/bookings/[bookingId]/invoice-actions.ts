"use server";

import { prisma } from "@/lib/prisma";
import { buildLineItemsForBooking, sumLineItems, applyTaxAndWaiver } from "@/lib/invoice";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { stripe, STRIPE_CONFIGURED } from "@/lib/stripe";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { sendEmail, brandedEmailHtml } from "@/lib/email";

export async function generateInvoice(bookingId: string) {
  const booking = await prisma.booking.findUniqueOrThrow({
    where: { id: bookingId },
    include: { items: { include: { item: true } } },
  });

  const organization = await prisma.organization.findUniqueOrThrow({ where: { id: DEFAULT_ORG_ID } });
  const lineItems = buildLineItemsForBooking(booking);
  const finalLineItems = applyTaxAndWaiver(lineItems, organization);
  const amountDue = sumLineItems(finalLineItems);

  const invoice = await prisma.invoice.create({
    data: {
      bookingId: booking.id,
      amountDue,
      status: "DRAFT",
      lineItems: { create: finalLineItems },
    },
  });

  redirect(`/invoices/${invoice.id}`);
}

export async function sendInvoice(invoiceId: string) {
  const invoice = await prisma.invoice.update({
    where: { id: invoiceId },
    data: { status: "SENT" },
    include: { booking: { include: { client: true } } },
  });

  if (invoice.booking.client.email) {
    const hdrs = await headers();
    const origin = hdrs.get("origin") ?? `http://${hdrs.get("host")}`;
    const balance = Number(invoice.amountDue) - Number(invoice.amountPaid);
    const payUrl = `${origin}/invoices/${invoiceId}/pay`;
    const eventLabel = invoice.booking.eventName ?? "your rental";

    await sendEmail({
      to: invoice.booking.client.email,
      subject: `Your invoice for ${eventLabel} — Stone Orchid Rentals`,
      body: `Hi ${invoice.booking.client.name},\n\nYour balance of $${balance.toFixed(2)} for ${eventLabel} is ready. You can review and pay it here:\n${payUrl}\n\nQuestions? Just reply to this email.\n\nThank you,\nStone Orchid Rentals`,
      html: brandedEmailHtml({
        heading: "Your invoice is ready",
        bodyHtml: `
          <p>Hi ${invoice.booking.client.name},</p>
          <p>Here's the invoice for <strong>${eventLabel}</strong>.</p>
          <p style="font-size:24px;color:${"#361722"};margin:20px 0;"><strong>$${balance.toFixed(2)}</strong> due</p>
          <p>Questions about anything on it? Just reply to this email — we're happy to help.</p>
        `,
        ctaLabel: "Review & pay invoice",
        ctaUrl: payUrl,
      }),
    });
  }

  redirect(`/invoices/${invoiceId}`);
}

/** Adds a manual line item (delivery fee, discount, etc.) to a draft invoice and recalculates the total. */
export async function addManualLineItem(invoiceId: string, formData: FormData) {
  const description = String(formData.get("description") ?? "").trim();
  const quantity = parseInt(String(formData.get("quantity") ?? "1"), 10) || 1;
  const unitAmount = parseFloat(String(formData.get("unitAmount") ?? "0"));

  if (!description || Number.isNaN(unitAmount)) {
    revalidatePath(`/invoices/${invoiceId}`);
    return;
  }

  await prisma.invoiceLineItem.create({
    data: { invoiceId, description, quantity, unitAmount },
  });

  const lineItems = await prisma.invoiceLineItem.findMany({ where: { invoiceId } });
  const amountDue = lineItems.reduce((sum, li) => sum + li.quantity * Number(li.unitAmount), 0);
  await prisma.invoice.update({ where: { id: invoiceId }, data: { amountDue } });

  revalidatePath(`/invoices/${invoiceId}`);
}

/**
 * Applies a payment received outside Stripe (cash, check, a deposit, or a
 * reconciled bank transaction) to an invoice. Supports partial payments: the
 * invoice moves to PARTIALLY_PAID until amountPaid reaches amountDue, at
 * which point it (and the booking) move to PAID — same end state the
 * Stripe/simulate-payment flow reaches.
 */
export async function applyInvoicePayment(invoiceId: string, amount: number) {
  if (Number.isNaN(amount) || amount <= 0) return;

  const existing = await prisma.invoice.findUniqueOrThrow({ where: { id: invoiceId } });
  const newAmountPaid = Number(existing.amountPaid) + amount;
  const isPaidInFull = newAmountPaid >= Number(existing.amountDue);

  const invoice = await prisma.invoice.update({
    where: { id: invoiceId },
    data: {
      amountPaid: newAmountPaid,
      status: isPaidInFull ? "PAID" : "PARTIALLY_PAID",
      paidAt: isPaidInFull ? new Date() : existing.paidAt,
    },
    include: { booking: { include: { client: true } } },
  });

  if (isPaidInFull) {
    await prisma.booking.update({ where: { id: invoice.bookingId }, data: { status: "PAID" } });
  }

  if (invoice.booking.client.email) {
    const eventLabel = invoice.booking.eventName ?? "your rental";
    const remaining = Number(invoice.amountDue) - newAmountPaid;
    await sendEmail({
      to: invoice.booking.client.email,
      subject: `Payment received — ${eventLabel}`,
      body: isPaidInFull
        ? `Hi ${invoice.booking.client.name},\n\nWe've received your payment of $${amount.toFixed(2)} for ${eventLabel}. Your invoice is now paid in full — thank you!\n\nStone Orchid Rentals`
        : `Hi ${invoice.booking.client.name},\n\nWe've received your payment of $${amount.toFixed(2)} for ${eventLabel}. Remaining balance: $${remaining.toFixed(2)}.\n\nStone Orchid Rentals`,
      html: brandedEmailHtml({
        heading: isPaidInFull ? "Payment received — thank you!" : "Payment received",
        bodyHtml: `
          <p>Hi ${invoice.booking.client.name},</p>
          <p>We've received your payment of <strong>$${amount.toFixed(2)}</strong> for ${eventLabel}.</p>
          ${
            isPaidInFull
              ? `<p>Your invoice is now <strong>paid in full</strong>. We can't wait to help make your event beautiful!</p>`
              : `<p>Remaining balance: <strong>$${remaining.toFixed(2)}</strong>.</p>`
          }
        `,
      }),
    });
  }
}

export async function recordManualPayment(invoiceId: string, formData: FormData) {
  const amount = parseFloat(String(formData.get("amount") ?? "0"));
  await applyInvoicePayment(invoiceId, amount);
  revalidatePath(`/invoices/${invoiceId}`);
}

/**
 * Starts payment for an invoice. With a real Stripe secret key configured,
 * creates a live Checkout Session and redirects there. Without one (no
 * Stripe account available in this environment), redirects to an in-app
 * "simulate payment" confirmation page instead, so the rest of the flow
 * (webhook-equivalent status update) is still exercised end-to-end.
 */
export async function startInvoicePayment(invoiceId: string) {
  const invoice = await prisma.invoice.findUniqueOrThrow({
    where: { id: invoiceId },
    include: { lineItems: true, booking: { include: { client: true } } },
  });

  if (!STRIPE_CONFIGURED || !stripe) {
    redirect(`/invoices/${invoiceId}/pay`);
  }

  const hdrs = await headers();
  const origin = hdrs.get("origin") ?? `http://${hdrs.get("host")}`;

  // Charge the remaining balance as a single line item rather than the
  // original per-item breakdown, so this still charges the right amount
  // after a partial/manual payment has already been recorded.
  const balance = Number(invoice.amountDue) - Number(invoice.amountPaid);

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: invoice.booking.client.email ?? undefined,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: Math.round(balance * 100),
          product_data: { name: `Invoice balance — ${invoice.booking.eventName ?? "booking"}` },
        },
      },
    ],
    success_url: `${origin}/invoices/${invoiceId}?paid=1`,
    cancel_url: `${origin}/invoices/${invoiceId}`,
    metadata: { invoiceId: invoice.id },
  });

  await prisma.invoice.update({
    where: { id: invoiceId },
    data: { stripeCheckoutSessionId: session.id },
  });

  redirect(session.url!);
}

/** Stand-in for the Stripe webhook when no real Stripe account is wired up. Pays off the remaining balance. */
export async function simulatePayment(invoiceId: string) {
  const existing = await prisma.invoice.findUniqueOrThrow({ where: { id: invoiceId } });
  const balance = Number(existing.amountDue) - Number(existing.amountPaid);

  await applyInvoicePayment(invoiceId, balance);

  redirect(`/invoices/${invoiceId}`);
}
