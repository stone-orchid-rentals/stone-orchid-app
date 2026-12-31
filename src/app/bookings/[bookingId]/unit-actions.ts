"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function setBookingItemUnits(bookingId: string, bookingItemId: string, formData: FormData) {
  const selected = formData.getAll("unitId").map(String);

  await prisma.$transaction([
    prisma.bookingItemUnit.deleteMany({ where: { bookingItemId } }),
    ...(selected.length > 0
      ? [
          prisma.bookingItemUnit.createMany({
            data: selected.map((itemUnitId) => ({ bookingItemId, itemUnitId })),
          }),
        ]
      : []),
  ]);

  revalidatePath(`/bookings/${bookingId}`);
  revalidatePath(`/bookings/${bookingId}/packing-list`);
}
