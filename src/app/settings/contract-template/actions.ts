"use server";

import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { revalidatePath } from "next/cache";

export async function saveContractTemplate(formData: FormData) {
  const template = String(formData.get("template") ?? "");
  await prisma.organization.update({
    where: { id: DEFAULT_ORG_ID },
    data: { contractTemplate: template },
  });
  revalidatePath("/settings/contract-template");
}

export async function resetContractTemplate() {
  await prisma.organization.update({
    where: { id: DEFAULT_ORG_ID },
    data: { contractTemplate: null },
  });
  revalidatePath("/settings/contract-template");
}

export async function saveTaxRate(formData: FormData) {
  const raw = String(formData.get("taxRatePercent") ?? "").trim();
  const rate = raw ? parseFloat(raw) : null;
  await prisma.organization.update({
    where: { id: DEFAULT_ORG_ID },
    data: { taxRatePercent: rate != null && !Number.isNaN(rate) ? rate : null },
  });
  revalidatePath("/settings/contract-template");
}

export async function saveDamageWaiver(formData: FormData) {
  const raw = String(formData.get("damageWaiverPercent") ?? "").trim();
  const rate = raw ? parseFloat(raw) : null;
  await prisma.organization.update({
    where: { id: DEFAULT_ORG_ID },
    data: { damageWaiverPercent: rate != null && !Number.isNaN(rate) ? rate : null },
  });
  revalidatePath("/settings/contract-template");
}

export async function saveReviewLink(formData: FormData) {
  const link = String(formData.get("reviewLink") ?? "").trim();
  await prisma.organization.update({
    where: { id: DEFAULT_ORG_ID },
    data: { reviewLink: link || null },
  });
  revalidatePath("/settings/contract-template");
}
