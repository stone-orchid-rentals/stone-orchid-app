"use server";

import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { toDateOnly } from "@/lib/availability";
import { renderContract } from "@/lib/contract";
import { buildLineItemsForBooking, sumLineItems } from "@/lib/invoice";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { sendEmail, brandedEmailHtml } from "@/lib/email";

export async function createProposal(formData: FormData) {
  const clientName = String(formData.get("clientName") ?? "").trim();
  const clientEmail = String(formData.get("clientEmail") ?? "").trim();
  const clientPhone = String(formData.get("clientPhone") ?? "").trim();
  const eventName = String(formData.get("eventName") ?? "").trim();
  const venue = String(formData.get("venue") ?? "").trim();
  const startRaw = String(formData.get("startDate") ?? "");
  const endRaw = String(formData.get("endDate") ?? "");

  if (!clientName || !startRaw || !endRaw) return;

  const proposal = await prisma.proposal.create({
    data: {
      organizationId: DEFAULT_ORG_ID,
      clientName,
      clientEmail: clientEmail || undefined,
      clientPhone: clientPhone || undefined,
      eventName: eventName || undefined,
      venue: venue || undefined,
      startDate: toDateOnly(startRaw),
      endDate: toDateOnly(endRaw),
    },
  });

  redirect(`/proposals/${proposal.id}`);
}

export async function addOption(proposalId: string, formData: FormData) {
  const label = String(formData.get("label") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (!label) return;

  const count = await prisma.proposalOption.count({ where: { proposalId } });
  await prisma.proposalOption.create({
    data: { proposalId, label, description: description || undefined, sortOrder: count },
  });

  revalidatePath(`/proposals/${proposalId}`);
}

export async function deleteOption(proposalId: string, optionId: string) {
  await prisma.proposalOption.delete({ where: { id: optionId } });
  revalidatePath(`/proposals/${proposalId}`);
}

export async function addOptionItem(proposalId: string, optionId: string, formData: FormData) {
  const itemId = String(formData.get("itemId") ?? "");
  const quantity = parseInt(String(formData.get("quantity") ?? "1"), 10) || 1;
  if (!itemId) return;

  const existing = await prisma.proposalOptionItem.findFirst({ where: { optionId, itemId } });
  if (existing) {
    await prisma.proposalOptionItem.update({ where: { id: existing.id }, data: { quantity: existing.quantity + quantity } });
  } else {
    await prisma.proposalOptionItem.create({ data: { optionId, itemId, quantity } });
  }

  revalidatePath(`/proposals/${proposalId}`);
}

export async function removeOptionItem(proposalId: string, optionItemId: string) {
  await prisma.proposalOptionItem.delete({ where: { id: optionItemId } });
  revalidatePath(`/proposals/${proposalId}`);
}

export async function sendProposal(proposalId: string) {
  const proposal = await prisma.proposal.update({
    where: { id: proposalId },
    data: { status: "SENT" },
  });

  if (proposal.clientEmail) {
    const hdrs = await headers();
    const origin = hdrs.get("origin") ?? `http://${hdrs.get("host")}`;
    const viewUrl = `${origin}/proposals/${proposalId}/view`;
    const eventLabel = proposal.eventName ?? "your event";

    await sendEmail({
      to: proposal.clientEmail,
      subject: `Your proposal for ${eventLabel} — Stone Orchid Rentals`,
      body: `Hi ${proposal.clientName},\n\nYour rental proposal for ${eventLabel} is ready to review:\n${viewUrl}\n\nThank you,\nStone Orchid Rentals`,
      html: brandedEmailHtml({
        heading: "Your proposal is ready",
        bodyHtml: `
          <p>Hi ${proposal.clientName},</p>
          <p>We've put together rental options for <strong>${eventLabel}</strong>. Take a look and pick the one that's right for you.</p>
        `,
        ctaLabel: "View your proposal",
        ctaUrl: viewUrl,
      }),
    });
  }

  revalidatePath(`/proposals/${proposalId}`);
}

/**
 * Client accepts one option: finds/creates the Client record, creates the
 * Booking with that option's items, generates a contract, and generates an
 * invoice (including a tax line if the organization has a tax rate set) —
 * then sends the client straight to sign the contract.
 */
export async function acceptProposal(proposalId: string, optionId: string) {
  const proposal = await prisma.proposal.findUniqueOrThrow({
    where: { id: proposalId },
    include: { options: { include: { items: { include: { item: true } } } } },
  });
  if (proposal.status === "ACCEPTED" && proposal.bookingId) {
    const existingContract = await prisma.contract.findFirst({
      where: { bookingId: proposal.bookingId },
      orderBy: { createdAt: "desc" },
    });
    if (existingContract) redirect(`/contracts/${existingContract.id}/sign`);
  }

  const option = proposal.options.find((o) => o.id === optionId);
  if (!option) throw new Error("Option not found");

  const organization = await prisma.organization.findUniqueOrThrow({ where: { id: DEFAULT_ORG_ID } });

  const client =
    (proposal.clientEmail
      ? await prisma.client.findFirst({ where: { organizationId: DEFAULT_ORG_ID, email: proposal.clientEmail } })
      : null) ??
    (await prisma.client.create({
      data: {
        organizationId: DEFAULT_ORG_ID,
        name: proposal.clientName,
        email: proposal.clientEmail || undefined,
        phone: proposal.clientPhone || undefined,
      },
    }));

  const booking = await prisma.booking.create({
    data: {
      organizationId: DEFAULT_ORG_ID,
      clientId: client.id,
      eventName: proposal.eventName || undefined,
      venue: proposal.venue || undefined,
      startDate: proposal.startDate,
      endDate: proposal.endDate,
      status: "CONTRACT_SENT",
      items: {
        create: option.items.map((oi) => ({ itemId: oi.itemId, quantity: oi.quantity })),
      },
    },
    include: { client: true, items: { include: { item: true } } },
  });

  await prisma.proposalOption.updateMany({ where: { proposalId }, data: { isSelected: false } });
  await prisma.proposalOption.update({ where: { id: optionId }, data: { isSelected: true } });
  await prisma.proposal.update({
    where: { id: proposalId },
    data: { status: "ACCEPTED", bookingId: booking.id },
  });

  const contractContent = renderContract(booking, organization);
  const contract = await prisma.contract.create({
    data: { bookingId: booking.id, content: contractContent, status: "SENT" },
  });

  const lineItems = buildLineItemsForBooking(booking);
  const subtotal = sumLineItems(lineItems);
  const taxRate = organization.taxRatePercent ? Number(organization.taxRatePercent) : 0;
  const finalLineItems =
    taxRate > 0
      ? [...lineItems, { description: `Sales tax (${taxRate}%)`, quantity: 1, unitAmount: subtotal * (taxRate / 100) }]
      : lineItems;
  const amountDue = sumLineItems(finalLineItems);

  await prisma.invoice.create({
    data: {
      bookingId: booking.id,
      amountDue,
      status: "DRAFT",
      lineItems: { create: finalLineItems },
    },
  });

  redirect(`/contracts/${contract.id}/sign`);
}
