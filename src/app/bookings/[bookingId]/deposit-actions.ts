"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function setDepositAmount(bookingId: string, formData: FormData) {
  const amountRaw = String(formData.get("depositAmount") ?? "").trim();
  const amount = amountRaw ? Number(amountRaw) : null;

  await prisma.booking.update({
    where: { id: bookingId },
    data: {
      depositAmount: amount,
      depositStatus: amount ? "HELD" : "NONE",
      depositPaidAt: amount ? new Date() : null,
      depositRefundedAt: null,
    },
  });

  revalidatePath(`/bookings/${bookingId}`);
}

export async function refundDeposit(bookingId: string) {
  await prisma.booking.update({
    where: { id: bookingId },
    data: { depositStatus: "REFUNDED", depositRefundedAt: new Date() },
  });
  revalidatePath(`/bookings/${bookingId}`);
}

export async function forfeitDeposit(bookingId: string) {
  await prisma.booking.update({
    where: { id: bookingId },
    data: { depositStatus: "FORFEITED" },
  });
  revalidatePath(`/bookings/${bookingId}`);
}
