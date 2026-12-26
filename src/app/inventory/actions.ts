"use server";

import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { saveUploadedPhoto } from "@/lib/storage";

function parseItemFields(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const qtyTotal = parseInt(String(formData.get("qtyTotal") ?? "1"), 10) || 1;
  const dailyRateRaw = String(formData.get("dailyRate") ?? "").trim();
  const dimensions = String(formData.get("dimensions") ?? "").trim();
  const material = String(formData.get("material") ?? "").trim();
  const storageLocation = String(formData.get("storageLocation") ?? "").trim();
  const replacementCostRaw = String(formData.get("replacementCost") ?? "").trim();
  const condition = String(formData.get("condition") ?? "GOOD");
  const conditionNotes = String(formData.get("conditionNotes") ?? "").trim();
  const lowStockThresholdRaw = String(formData.get("lowStockThreshold") ?? "").trim();

  return {
    name,
    description: description || null,
    category: category || null,
    qtyTotal,
    dailyRate: dailyRateRaw ? parseFloat(dailyRateRaw) : null,
    dimensions: dimensions || null,
    material: material || null,
    storageLocation: storageLocation || null,
    replacementCost: replacementCostRaw ? parseFloat(replacementCostRaw) : null,
    condition: condition as "GOOD" | "NEEDS_CLEANING" | "NEEDS_REPAIR" | "RETIRED",
    conditionNotes: conditionNotes || null,
    lowStockThreshold: lowStockThresholdRaw ? parseInt(lowStockThresholdRaw, 10) : null,
  };
}

export async function createItem(formData: FormData) {
  const fields = parseItemFields(formData);
  if (!fields.name) return;

  const photo = formData.get("photo") as File | null;
  const imageUrl = photo ? await saveUploadedPhoto(photo) : null;

  const item = await prisma.item.create({
    data: { organizationId: DEFAULT_ORG_ID, ...fields, imageUrl },
  });

  redirect(`/inventory/${item.id}`);
}

export async function updateItem(itemId: string, formData: FormData) {
  const fields = parseItemFields(formData);
  if (!fields.name) return;

  const photo = formData.get("photo") as File | null;
  const imageUrl = photo ? await saveUploadedPhoto(photo) : undefined;

  await prisma.item.update({
    where: { id: itemId },
    data: { ...fields, ...(imageUrl ? { imageUrl } : {}) },
  });

  revalidatePath(`/inventory/${itemId}`);
  revalidatePath("/inventory");
  redirect(`/inventory/${itemId}`);
}

export async function deactivateItem(itemId: string) {
  await prisma.item.update({ where: { id: itemId }, data: { active: false } });
  revalidatePath("/inventory");
  redirect("/inventory");
}
