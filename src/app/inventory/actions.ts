"use server";

import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { saveUploadedPhoto, saveUploadedPhotos } from "@/lib/storage";

async function syncCoverPhoto(itemId: string) {
  const first = await prisma.itemImage.findFirst({ where: { itemId }, orderBy: { sortOrder: "asc" } });
  await prisma.item.update({ where: { id: itemId }, data: { imageUrl: first?.url ?? null } });
}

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
  const turnaroundDaysRaw = String(formData.get("turnaroundDays") ?? "").trim();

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
    turnaroundDays: turnaroundDaysRaw ? parseInt(turnaroundDaysRaw, 10) : 0,
  };
}

export async function createItem(formData: FormData) {
  const fields = parseItemFields(formData);
  if (!fields.name) return;

  const photos = formData.getAll("photos") as File[];
  const urls = await saveUploadedPhotos(photos);

  const item = await prisma.item.create({
    data: {
      organizationId: DEFAULT_ORG_ID,
      ...fields,
      imageUrl: urls[0] ?? null,
      images: urls.length ? { create: urls.map((url, i) => ({ url, sortOrder: i })) } : undefined,
    },
  });

  redirect(`/inventory/${item.id}`);
}

export async function updateItem(itemId: string, formData: FormData) {
  const fields = parseItemFields(formData);
  if (!fields.name) return;

  const photos = formData.getAll("photos") as File[];
  const urls = await saveUploadedPhotos(photos);

  await prisma.item.update({
    where: { id: itemId },
    data: { ...fields },
  });

  if (urls.length) {
    const maxOrder = await prisma.itemImage.aggregate({ where: { itemId }, _max: { sortOrder: true } });
    const start = (maxOrder._max.sortOrder ?? -1) + 1;
    await prisma.itemImage.createMany({
      data: urls.map((url, i) => ({ itemId, url, sortOrder: start + i })),
    });
    await syncCoverPhoto(itemId);
  }

  revalidatePath(`/inventory/${itemId}`);
  revalidatePath(`/inventory/${itemId}/edit`);
  revalidatePath("/inventory");
  redirect(`/inventory/${itemId}`);
}

export async function bulkAssignPhotos(formData: FormData) {
  const files = formData.getAll("photos") as File[];
  const itemIds = JSON.parse(String(formData.get("itemIds") ?? "[]")) as string[];

  const affected = new Set<string>();
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const itemId = itemIds[i];
    if (!file || file.size === 0 || !itemId) continue;

    const [url] = await saveUploadedPhotos([file]);
    if (!url) continue;

    const maxOrder = await prisma.itemImage.aggregate({ where: { itemId }, _max: { sortOrder: true } });
    await prisma.itemImage.create({ data: { itemId, url, sortOrder: (maxOrder._max.sortOrder ?? -1) + 1 } });
    affected.add(itemId);
  }

  for (const itemId of affected) {
    await syncCoverPhoto(itemId);
    revalidatePath(`/inventory/${itemId}`);
  }
  revalidatePath("/inventory");

  return { uploaded: affected.size };
}

export async function deleteItemImage(itemId: string, imageId: string) {
  await prisma.itemImage.delete({ where: { id: imageId } });
  await syncCoverPhoto(itemId);
  revalidatePath(`/inventory/${itemId}/edit`);
  revalidatePath(`/inventory/${itemId}`);
  revalidatePath("/inventory");
}

export async function moveItemImage(itemId: string, imageId: string, direction: "up" | "down") {
  const images = await prisma.itemImage.findMany({ where: { itemId }, orderBy: { sortOrder: "asc" } });
  const idx = images.findIndex((img) => img.id === imageId);
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (idx === -1 || swapIdx < 0 || swapIdx >= images.length) return;

  const a = images[idx];
  const b = images[swapIdx];
  await prisma.$transaction([
    prisma.itemImage.update({ where: { id: a.id }, data: { sortOrder: b.sortOrder } }),
    prisma.itemImage.update({ where: { id: b.id }, data: { sortOrder: a.sortOrder } }),
  ]);
  await syncCoverPhoto(itemId);
  revalidatePath(`/inventory/${itemId}/edit`);
  revalidatePath(`/inventory/${itemId}`);
  revalidatePath("/inventory");
}

export async function deactivateItem(itemId: string) {
  await prisma.item.update({ where: { id: itemId }, data: { active: false } });
  revalidatePath("/inventory");
  redirect("/inventory");
}

export async function addItemUnit(itemId: string, formData: FormData) {
  const tag = String(formData.get("tag") ?? "").trim();
  if (!tag) return;

  await prisma.itemUnit.create({ data: { itemId, tag } });
  revalidatePath(`/inventory/${itemId}`);
}

export async function updateItemUnit(itemId: string, unitId: string, formData: FormData) {
  const condition = String(formData.get("condition") ?? "GOOD");
  const conditionNotes = String(formData.get("conditionNotes") ?? "").trim();

  await prisma.itemUnit.update({
    where: { id: unitId },
    data: { condition: condition as never, conditionNotes: conditionNotes || null },
  });
  revalidatePath(`/inventory/${itemId}`);
}

export async function retireItemUnit(itemId: string, unitId: string) {
  await prisma.itemUnit.update({ where: { id: unitId }, data: { active: false } });
  revalidatePath(`/inventory/${itemId}`);
}
