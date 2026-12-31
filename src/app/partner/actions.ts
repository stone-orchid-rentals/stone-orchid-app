"use server";

import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { toDateOnly, getMinAvailableQtyBulk } from "@/lib/availability";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export async function createPartnerBooking(formData: FormData) {
  const clientName = String(formData.get("clientName") ?? "").trim();
  const eventName = String(formData.get("eventName") ?? "").trim();
  const venue = String(formData.get("venue") ?? "").trim();
  const startRaw = String(formData.get("startDate") ?? "");
  const endRaw = String(formData.get("endDate") ?? "");
  if (!clientName || !startRaw || !endRaw) return;

  const booking = await prisma.partnerBooking.create({
    data: {
      organizationId: DEFAULT_ORG_ID,
      clientName,
      eventName: eventName || undefined,
      venue: venue || undefined,
      startDate: toDateOnly(startRaw),
      endDate: toDateOnly(endRaw),
      // A tentative hold defaults to a 14-day expiry so it can't sit on
      // inventory forever; staff or the partner can extend it anytime.
      holdExpiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
  });

  redirect(`/partner/${booking.id}`);
}

export async function updatePartnerBookingInfo(partnerBookingId: string, formData: FormData) {
  const clientName = String(formData.get("clientName") ?? "").trim();
  const eventName = String(formData.get("eventName") ?? "").trim();
  const venue = String(formData.get("venue") ?? "").trim();
  const startRaw = String(formData.get("startDate") ?? "");
  const endRaw = String(formData.get("endDate") ?? "");
  const pricingNotes = String(formData.get("pricingNotes") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();
  const holdExpiresRaw = String(formData.get("holdExpiresAt") ?? "");
  if (!clientName || !startRaw || !endRaw) return;

  await prisma.partnerBooking.update({
    where: { id: partnerBookingId },
    data: {
      clientName,
      eventName: eventName || null,
      venue: venue || null,
      startDate: toDateOnly(startRaw),
      endDate: toDateOnly(endRaw),
      pricingNotes: pricingNotes || null,
      notes: notes || null,
      holdExpiresAt: holdExpiresRaw ? toDateOnly(holdExpiresRaw) : null,
    },
  });

  revalidatePath(`/partner/${partnerBookingId}`);
}

export async function setPartnerBookingStatus(partnerBookingId: string, status: "TENTATIVE" | "FINAL") {
  await prisma.partnerBooking.update({ where: { id: partnerBookingId }, data: { status } });
  revalidatePath(`/partner/${partnerBookingId}`);
  revalidatePath("/partner");
}

export async function addPartnerBookingItem(partnerBookingId: string, formData: FormData) {
  const itemId = String(formData.get("itemId") ?? "");
  const requestedQty = parseInt(String(formData.get("quantity") ?? "1"), 10) || 1;
  if (!itemId) return;

  const pb = await prisma.partnerBooking.findUniqueOrThrow({ where: { id: partnerBookingId } });
  const existing = await prisma.partnerBookingItem.findFirst({ where: { partnerBookingId, itemId } });

  // Re-check availability server-side (not just trust the client's UI hint),
  // since she's reserving real shared inventory, not just filling out a form.
  // excludePartnerBookingId means this already ignores her own existing hold
  // on this item, so it's the true room left to add on top of it.
  const availableMap = await getMinAvailableQtyBulk([itemId], pb.startDate, pb.endDate, {
    excludePartnerBookingId: partnerBookingId,
  });
  const roomLeft = Math.max(0, availableMap.get(itemId) ?? 0);
  const quantity = Math.min(requestedQty, roomLeft);
  if (quantity <= 0) return;

  if (existing) {
    await prisma.partnerBookingItem.update({ where: { id: existing.id }, data: { quantity: existing.quantity + quantity } });
  } else {
    await prisma.partnerBookingItem.create({ data: { partnerBookingId, itemId, quantity } });
  }

  revalidatePath(`/partner/${partnerBookingId}`);
}

export async function updatePartnerBookingItemQuantity(partnerBookingId: string, itemRowId: string, formData: FormData) {
  const requestedQty = parseInt(String(formData.get("quantity") ?? "1"), 10) || 1;

  const row = await prisma.partnerBookingItem.findUniqueOrThrow({ where: { id: itemRowId } });
  const pb = await prisma.partnerBooking.findUniqueOrThrow({ where: { id: partnerBookingId } });

  // Room left not counting this row's own current hold (which disappears
  // from "already booked" the moment we overwrite it with the new amount).
  const availableMap = await getMinAvailableQtyBulk([row.itemId], pb.startDate, pb.endDate, {
    excludePartnerBookingId: partnerBookingId,
  });
  const roomLeft = Math.max(0, availableMap.get(row.itemId) ?? 0);
  const quantity = Math.max(1, Math.min(requestedQty, roomLeft));

  await prisma.partnerBookingItem.update({ where: { id: itemRowId }, data: { quantity } });
  revalidatePath(`/partner/${partnerBookingId}`);
}

export async function removePartnerBookingItem(partnerBookingId: string, itemRowId: string) {
  await prisma.partnerBookingItem.delete({ where: { id: itemRowId } });
  revalidatePath(`/partner/${partnerBookingId}`);
}

export async function deletePartnerBooking(partnerBookingId: string) {
  await prisma.partnerBooking.delete({ where: { id: partnerBookingId } });
  redirect("/partner");
}

/**
 * Staff-side step: once a partner-entered wedding is FINAL, turn it into a
 * real Proposal (with one option pre-filled from her items) so staff can
 * review/adjust pricing and send it on to collect payment like any other
 * client proposal.
 */
export async function convertPartnerBooking(partnerBookingId: string) {
  const pb = await prisma.partnerBooking.findUniqueOrThrow({
    where: { id: partnerBookingId },
    include: { items: true },
  });
  if (pb.convertedProposalId) redirect(`/proposals/${pb.convertedProposalId}`);

  const proposal = await prisma.proposal.create({
    data: {
      organizationId: DEFAULT_ORG_ID,
      clientName: pb.clientName,
      eventName: pb.eventName,
      venue: pb.venue,
      startDate: pb.startDate,
      endDate: pb.endDate,
      notes: pb.pricingNotes ? `From G&G Corner — pricing notes: ${pb.pricingNotes}` : "From G&G Corner",
      options: {
        create: {
          label: pb.eventName || "G&G Package",
          sortOrder: 0,
          items: { create: pb.items.map((i) => ({ itemId: i.itemId, quantity: i.quantity })) },
        },
      },
    },
  });

  await prisma.partnerBooking.update({ where: { id: pb.id }, data: { convertedProposalId: proposal.id } });

  redirect(`/proposals/${proposal.id}`);
}
