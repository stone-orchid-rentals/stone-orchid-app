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
