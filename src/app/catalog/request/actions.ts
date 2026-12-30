"use server";

import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { toDateOnly } from "@/lib/availability";
import { redirect } from "next/navigation";
import { isBot } from "@/lib/honeypot";

export async function submitCatalogRequest(formData: FormData) {
  if (isBot(formData)) {
    redirect("/inquire/thanks");
  }

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const eventName = String(formData.get("eventName") ?? "").trim();
  const venue = String(formData.get("venue") ?? "").trim();
  const startRaw = String(formData.get("startDate") ?? "");
  const notes = String(formData.get("notes") ?? "").trim();
  const cartRaw = String(formData.get("cartJson") ?? "[]");

  if (!name || !email || !startRaw) {
    redirect("/catalog/request?error=1");
  }

  let cart: { itemId: string; quantity: number }[] = [];
  try {
    const parsed = JSON.parse(cartRaw);
    if (Array.isArray(parsed)) {
      cart = parsed
        .filter((c) => c && typeof c.itemId === "string" && Number.isFinite(c.quantity) && c.quantity > 0)
        .map((c) => ({ itemId: c.itemId, quantity: Math.floor(c.quantity) }));
    }
  } catch {
    cart = [];
  }

  const start = toDateOnly(startRaw);

  const validItems = cart.length
    ? await prisma.item.findMany({
        where: { id: { in: cart.map((c) => c.itemId) }, organizationId: DEFAULT_ORG_ID, active: true },
        select: { id: true },
      })
    : [];
  const validIds = new Set(validItems.map((i) => i.id));
  const items = cart.filter((c) => validIds.has(c.itemId));

  const client = await prisma.client.create({
    data: { organizationId: DEFAULT_ORG_ID, name, email, phone: phone || undefined },
  });

  await prisma.booking.create({
    data: {
      organizationId: DEFAULT_ORG_ID,
      clientId: client.id,
      eventName: eventName || undefined,
      venue: venue || undefined,
      startDate: start,
      endDate: start,
      status: "INQUIRY",
      notes: notes || undefined,
      items: items.length
        ? { create: items.map((i) => ({ itemId: i.itemId, quantity: i.quantity })) }
        : undefined,
    },
  });

  redirect(`/inquire/thanks?name=${encodeURIComponent(name)}`);
}
