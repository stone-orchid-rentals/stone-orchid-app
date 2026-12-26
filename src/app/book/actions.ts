"use server";

import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { checkAvailability, toDateOnly } from "@/lib/availability";
import { redirect } from "next/navigation";

export type CreateBookingResult =
  | { ok: true; bookingId: string }
  | { ok: false; error: string };

export async function createBooking(formData: FormData): Promise<CreateBookingResult> {
  const clientName = String(formData.get("clientName") ?? "").trim();
  const clientEmail = String(formData.get("clientEmail") ?? "").trim();
  const clientPhone = String(formData.get("clientPhone") ?? "").trim();
  const eventName = String(formData.get("eventName") ?? "").trim();
  const venue = String(formData.get("venue") ?? "").trim();
  const startRaw = String(formData.get("startDate") ?? "");
  const endRaw = String(formData.get("endDate") ?? "");

  if (!clientName || !startRaw || !endRaw) {
    return { ok: false, error: "Client name and both dates are required." };
  }

  const start = toDateOnly(startRaw);
  const end = toDateOnly(endRaw);
  if (end < start) {
    return { ok: false, error: "End date can't be before start date." };
  }

  const itemRequests: { itemId: string; quantity: number }[] = [];
  for (const [key, value] of formData.entries()) {
    const match = key.match(/^qty_(.+)$/);
    if (match) {
      const quantity = parseInt(String(value), 10);
      if (quantity > 0) {
        itemRequests.push({ itemId: match[1], quantity });
      }
    }
  }

  if (itemRequests.length === 0) {
    return { ok: false, error: "Select at least one item to book." };
  }

  try {
    const bookingId = await prisma.$transaction(async (tx) => {
      // Re-check availability inside the transaction so two concurrent
      // bookings for the same item/dates can't both pass the check and
      // double-book it.
      const conflicts = await checkAvailability(itemRequests, start, end, undefined, tx);
      if (conflicts.length > 0) {
        const detail = conflicts
          .map((c) => `${c.itemName} (asked for ${c.requestedQty}, only ${c.availableQty} free on ${c.worstDay})`)
          .join("; ");
        throw new Error(`Not available: ${detail}`);
      }

      const existingClient = clientEmail
        ? await tx.client.findFirst({ where: { organizationId: DEFAULT_ORG_ID, email: clientEmail } })
        : null;

      const client =
        existingClient ??
        (await tx.client.create({
          data: {
            organizationId: DEFAULT_ORG_ID,
            name: clientName,
            email: clientEmail || undefined,
            phone: clientPhone || undefined,
          },
        }));

      const booking = await tx.booking.create({
        data: {
          organizationId: DEFAULT_ORG_ID,
          clientId: client.id,
          eventName: eventName || undefined,
          venue: venue || undefined,
          startDate: start,
          endDate: end,
          status: "INQUIRY",
          items: {
            create: itemRequests.map((r) => ({ itemId: r.itemId, quantity: r.quantity })),
          },
        },
      });

      return booking.id;
    });

    return { ok: true, bookingId };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to create booking." };
  }
}

export async function createBookingAndRedirect(formData: FormData) {
  const result = await createBooking(formData);
  if (result.ok) {
    redirect(`/bookings/${result.bookingId}`);
  }
  redirect(`/book?error=${encodeURIComponent(result.error)}`);
}
