"use server";

import { prisma } from "@/lib/prisma";
import { renderContract } from "@/lib/contract";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { sendEmail } from "@/lib/email";

export async function generateContract(bookingId: string) {
  const booking = await prisma.booking.findUniqueOrThrow({
    where: { id: bookingId },
    include: { client: true, items: { include: { item: true } }, organization: true },
  });

  const content = renderContract(booking, booking.organization);

  const contract = await prisma.contract.create({
    data: { bookingId: booking.id, content, status: "DRAFT" },
  });

  redirect(`/contracts/${contract.id}`);
}

export async function sendContract(contractId: string) {
  const contract = await prisma.contract.update({
    where: { id: contractId },
    data: { status: "SENT" },
  });

  const booking = await prisma.booking.update({
    where: { id: contract.bookingId },
    data: { status: "CONTRACT_SENT" },
    include: { client: true },
  });

  if (booking.client.email) {
    const hdrs = await headers();
    const origin = hdrs.get("origin") ?? `http://${hdrs.get("host")}`;
    await sendEmail({
      to: booking.client.email,
      subject: `Your rental agreement — ${booking.eventName ?? "Stone Orchid Rentals"}`,
      body: `Hi ${booking.client.name},\n\nPlease review and sign your rental agreement here:\n${origin}/contracts/${contractId}/sign\n\nThanks,\nStone Orchid Rentals`,
    });
  }

  redirect(`/contracts/${contractId}`);
}

export async function signContract(formData: FormData) {
  const contractId = String(formData.get("contractId") ?? "");
  const signerName = String(formData.get("signerName") ?? "").trim();

  if (!contractId || !signerName) {
    redirect(`/contracts/${contractId}/sign?error=1`);
  }

  const hdrs = await headers();
  const signerIp = hdrs.get("x-forwarded-for") ?? hdrs.get("x-real-ip") ?? "unknown";

  const contract = await prisma.contract.update({
    where: { id: contractId },
    data: { status: "SIGNED", signedAt: new Date(), signerName, signerIp },
  });

  await prisma.booking.update({
    where: { id: contract.bookingId },
    data: { status: "CONTRACT_SIGNED" },
  });

  redirect(`/contracts/${contractId}/sign/thanks`);
}
