"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function markDelivered(bookingId: string, formData: FormData) {
  const deliveryNotes = String(formData.get("deliveryNotes") ?? "").trim();

  await prisma.booking.update({
    where: { id: bookingId },
    data: { status: "DELIVERED", deliveredAt: new Date(), deliveryNotes: deliveryNotes || undefined },
  });

  revalidatePath(`/bookings/${bookingId}`);
}

export async function markReturned(bookingId: string, formData: FormData) {
  const returnNotes = String(formData.get("returnNotes") ?? "").trim();

  await prisma.booking.update({
    where: { id: bookingId },
    data: { status: "RETURNED", returnedAt: new Date(), returnNotes: returnNotes || undefined },
  });

  revalidatePath(`/bookings/${bookingId}`);
}

/** Records per-item returns reconciliation (what actually came back) for one booking line. */
export async function recordItemReturn(bookingId: string, bookingItemId: string, formData: FormData) {
  const quantityReturned = Number(formData.get("quantityReturned") ?? 0);
  const quantityMissing = Number(formData.get("quantityMissing") ?? 0);
  const quantityDamaged = Number(formData.get("quantityDamaged") ?? 0);
  const returnNotes = String(formData.get("itemReturnNotes") ?? "").trim();

  await prisma.bookingItem.update({
    where: { id: bookingItemId },
    data: {
      quantityReturned,
      quantityMissing,
      quantityDamaged,
      returnNotes: returnNotes || undefined,
      returnedAt: new Date(),
    },
  });

  revalidatePath(`/bookings/${bookingId}`);
}
