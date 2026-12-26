"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function addClientNote(clientId: string, formData: FormData) {
  const body = String(formData.get("body") ?? "").trim();
  if (!body) return;

  await prisma.clientNote.create({ data: { clientId, body } });
  revalidatePath(`/clients/${clientId}`);
}

export async function updateClientInfo(clientId: string, formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  if (!name) return;

  await prisma.client.update({
    where: { id: clientId },
    data: { name, email: email || null, phone: phone || null },
  });
  revalidatePath(`/clients/${clientId}`);
  revalidatePath("/clients");
}

/**
 * Merges a duplicate client into this one: moves all of the duplicate's
 * bookings and notes over, then deletes the duplicate record. Keeps this
 * client's own name/email/phone — only its history grows.
 */
export async function mergeClient(targetClientId: string, formData: FormData) {
  const sourceClientId = String(formData.get("sourceClientId") ?? "").trim();
  if (!sourceClientId || sourceClientId === targetClientId) return;

  await prisma.$transaction([
    prisma.booking.updateMany({ where: { clientId: sourceClientId }, data: { clientId: targetClientId } }),
    prisma.clientNote.updateMany({ where: { clientId: sourceClientId }, data: { clientId: targetClientId } }),
    prisma.client.delete({ where: { id: sourceClientId } }),
  ]);

  revalidatePath(`/clients/${targetClientId}`);
  revalidatePath("/clients");
}
