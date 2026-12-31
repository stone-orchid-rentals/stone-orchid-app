import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { DEFAULT_ORG_ID } from "@/lib/org";
import type { ReminderType } from "@/generated/prisma/client";

const DAY_MS = 1000 * 60 * 60 * 24;

const COOLDOWN_DAYS: Record<ReminderType, number> = {
  CONTRACT_UNSIGNED: 3,
  PAYMENT_DUE: 3,
  DELIVERY_UPCOMING: 1,
  RETURN_DUE: 1,
  REVIEW_REQUEST: 365, // effectively once ever per booking
  INQUIRY_FOLLOWUP: 4,
  PROPOSAL_FOLLOWUP: 4,
};

const REVIEW_REQUEST_DELAY_DAYS = 3;
const INQUIRY_FOLLOWUP_DELAY_DAYS = 2;
const PROPOSAL_FOLLOWUP_DELAY_DAYS = 3;

const APP_BASE_URL = process.env.APP_BASE_URL ?? "https://stone-orchid-rentals.netlify.app";

type DueReminder = {
  bookingId?: string;
  proposalId?: string;
  type: ReminderType;
  recipientEmail?: string;
  subject: string;
  body: string;
};

async function wasRemindedRecently(
  target: { bookingId?: string; proposalId?: string },
  type: ReminderType,
): Promise<boolean> {
  const cutoff = new Date(Date.now() - COOLDOWN_DAYS[type] * DAY_MS);
  const recent = await prisma.reminder.findFirst({
    where: { ...target, type, createdAt: { gte: cutoff } },
  });
  return recent !== null;
}

/**
 * Scans all active bookings for conditions that warrant a reminder:
 * - Contract sent but not signed for 3+ days
 * - Invoice sent but not paid, with the event within 7 days
 * - Delivery (event start) within 2 days and not yet marked delivered
 * - Event end date has passed and items haven't been marked returned
 */
export async function computeDueReminders(now: Date = new Date()): Promise<DueReminder[]> {
  const [bookings, proposals, organization] = await Promise.all([
    prisma.booking.findMany({
      where: { organizationId: DEFAULT_ORG_ID, status: { notIn: ["CANCELLED"] } },
      include: { client: true, contracts: true, invoices: true },
    }),
    prisma.proposal.findMany({
      where: { organizationId: DEFAULT_ORG_ID, status: "SENT" },
    }),
    prisma.organization.findUniqueOrThrow({ where: { id: DEFAULT_ORG_ID } }),
  ]);

  const due: DueReminder[] = [];

  for (const booking of bookings) {
    const daysUntilStart = (booking.startDate.getTime() - now.getTime()) / DAY_MS;
    const daysSinceEnd = (now.getTime() - booking.endDate.getTime()) / DAY_MS;

    // Stale inquiry: still just an INQUIRY a couple days after coming in,
    // with no proposal/contract sent yet — nudge the lead before they go cold.
    const daysSinceCreated = (now.getTime() - booking.createdAt.getTime()) / DAY_MS;
    if (
      booking.status === "INQUIRY" &&
      daysSinceCreated >= INQUIRY_FOLLOWUP_DELAY_DAYS &&
      !(await wasRemindedRecently({ bookingId: booking.id }, "INQUIRY_FOLLOWUP"))
    ) {
      due.push({
        bookingId: booking.id,
        type: "INQUIRY_FOLLOWUP",
        recipientEmail: booking.client.email ?? undefined,
        subject: `Still thinking about ${booking.eventName ?? "your event"}?`,
        body: `Hi ${booking.client.name}, just following up on your rental inquiry — we'd love to help bring your event together. Let us know if you have any questions or would like a proposal.`,
      });
    }

    // Contract sent but not signed for 3+ days
    const latestContract = booking.contracts[booking.contracts.length - 1];
    if (
      latestContract &&
      latestContract.status === "SENT" &&
      (now.getTime() - latestContract.createdAt.getTime()) / DAY_MS >= COOLDOWN_DAYS.CONTRACT_UNSIGNED &&
      !(await wasRemindedRecently({ bookingId: booking.id }, "CONTRACT_UNSIGNED"))
    ) {
      due.push({
        bookingId: booking.id,
        type: "CONTRACT_UNSIGNED",
        recipientEmail: booking.client.email ?? undefined,
        subject: `Please sign your rental agreement — ${booking.eventName ?? "your event"}`,
        body: `Hi ${booking.client.name}, your rental contract is still awaiting your signature. Please sign at your earliest convenience so we can confirm your order.`,
      });
    }

    // Invoice sent, unpaid, event within 7 days
    const unpaidInvoice = booking.invoices.find((inv) => inv.status === "SENT");
    if (
      unpaidInvoice &&
      daysUntilStart <= 7 &&
      daysUntilStart >= 0 &&
      !(await wasRemindedRecently({ bookingId: booking.id }, "PAYMENT_DUE"))
    ) {
      due.push({
        bookingId: booking.id,
        type: "PAYMENT_DUE",
        recipientEmail: booking.client.email ?? undefined,
        subject: `Payment due soon — ${booking.eventName ?? "your event"}`,
        body: `Hi ${booking.client.name}, your event is coming up and payment of $${unpaidInvoice.amountDue} is still outstanding. Please complete payment before the rental period begins.`,
      });
    }

    // Delivery upcoming: within 2 days, not yet delivered
    if (
      !booking.deliveredAt &&
      daysUntilStart <= 2 &&
      daysUntilStart >= 0 &&
      (booking.status === "CONTRACT_SIGNED" || booking.status === "PAID") &&
      !(await wasRemindedRecently({ bookingId: booking.id }, "DELIVERY_UPCOMING"))
    ) {
      due.push({
        bookingId: booking.id,
        type: "DELIVERY_UPCOMING",
        subject: `Delivery due soon — ${booking.eventName ?? booking.client.name}`,
        body: `Reminder: delivery/pickup for this booking is due within 2 days (event starts ${booking.startDate.toISOString().slice(0, 10)}).`,
      });
    }

    // Return due: event end date passed, not yet returned
    if (
      booking.status === "DELIVERED" &&
      daysSinceEnd >= 0 &&
      !(await wasRemindedRecently({ bookingId: booking.id }, "RETURN_DUE"))
    ) {
      due.push({
        bookingId: booking.id,
        type: "RETURN_DUE",
        subject: `Return/pickup due — ${booking.eventName ?? booking.client.name}`,
        body: `Reminder: this booking's rental period ended ${booking.endDate.toISOString().slice(0, 10)} and items haven't been marked returned yet.`,
      });
    }

    // Post-event review request: a few days after everything's wrapped up
    if (
      booking.status === "RETURNED" &&
      daysSinceEnd >= REVIEW_REQUEST_DELAY_DAYS &&
      !(await wasRemindedRecently({ bookingId: booking.id }, "REVIEW_REQUEST"))
    ) {
      const eventLabel = booking.eventName ?? "your event";
      const linkLine = organization.reviewLink
        ? `We'd be so grateful if you'd take a minute to leave us a review: ${organization.reviewLink}`
        : `We'd be so grateful if you'd take a minute to leave us a review on Google or Facebook.`;
      due.push({
        bookingId: booking.id,
        type: "REVIEW_REQUEST",
        recipientEmail: booking.client.email ?? undefined,
        subject: `How did we do? — ${eventLabel}`,
        body: `Hi ${booking.client.name}, thank you again for choosing Stone Orchid Rentals for ${eventLabel}! We hope everything was beautiful. ${linkLine}`,
      });
    }
  }

  for (const proposal of proposals) {
    const daysSinceSent = (now.getTime() - proposal.updatedAt.getTime()) / DAY_MS;
    if (
      daysSinceSent >= PROPOSAL_FOLLOWUP_DELAY_DAYS &&
      !(await wasRemindedRecently({ proposalId: proposal.id }, "PROPOSAL_FOLLOWUP"))
    ) {
      const viewUrl = `${APP_BASE_URL}/proposals/${proposal.id}/view`;
      due.push({
        proposalId: proposal.id,
        type: "PROPOSAL_FOLLOWUP",
        recipientEmail: proposal.clientEmail ?? undefined,
        subject: `Just checking in — your proposal for ${proposal.eventName ?? "your event"}`,
        body: `Hi ${proposal.clientName}, wanted to check whether you've had a chance to look over your rental proposal. You can review and select a package here: ${viewUrl}. Happy to answer any questions!`,
      });
    }
  }

  return due;
}

export type RunResult = { bookingId?: string; proposalId?: string; type: ReminderType; wasSent: boolean };

/** Computes due reminders, sends/simulates each, and logs them to prevent re-firing within the cooldown. */
export async function runReminders(): Promise<RunResult[]> {
  const due = await computeDueReminders();
  const results: RunResult[] = [];

  for (const r of due) {
    const wasSent = r.recipientEmail
      ? await sendEmail({ to: r.recipientEmail, subject: r.subject, body: r.body })
      : false; // internal (staff-facing) reminders have no recipient email to send to

    await prisma.reminder.create({
      data: {
        bookingId: r.bookingId,
        proposalId: r.proposalId,
        type: r.type,
        recipientEmail: r.recipientEmail,
        subject: r.subject,
        body: r.body,
        wasSent,
      },
    });

    results.push({ bookingId: r.bookingId, proposalId: r.proposalId, type: r.type, wasSent });
  }

  return results;
}
