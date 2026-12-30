import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";

type Db = typeof prisma | Prisma.TransactionClient;

/** Normalize to a date-only value (UTC midnight) so day comparisons are exact. */
export function toDateOnly(d: Date | string): Date {
  const date = new Date(d);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function eachDay(start: Date, end: Date): Date[] {
  const days: Date[] = [];
  const cur = new Date(start);
  while (cur <= end) {
    days.push(new Date(cur));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return days;
}

function addDays(d: Date, days: number): Date {
  const next = new Date(d);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

const ACTIVE_STATUSES = ["INQUIRY", "CONTRACT_SENT", "CONTRACT_SIGNED", "PAID", "DELIVERED"] as const;

/**
 * Returns booked quantity of an item per day over [start, end], counting only
 * bookings that haven't been cancelled. excludeBookingId lets a booking being
 * edited ignore its own existing reservation. Each existing booking's range
 * is padded by the item's turnaroundDays on both sides (cleaning/re-potting
 * buffer), so an item isn't treated as free the instant it's due back.
 */
export async function getBookedQuantityByDay(
  itemId: string,
  start: Date,
  end: Date,
  excludeBookingId?: string,
  db: Db = prisma
): Promise<Map<string, number>> {
  const item = await db.item.findUniqueOrThrow({ where: { id: itemId }, select: { turnaroundDays: true } });
  const buffer = item.turnaroundDays ?? 0;

  const bookingItems = await db.bookingItem.findMany({
    where: {
      itemId,
      booking: {
        status: { in: [...ACTIVE_STATUSES] },
        id: excludeBookingId ? { not: excludeBookingId } : undefined,
        startDate: { lte: addDays(end, buffer) },
        endDate: { gte: addDays(start, -buffer) },
      },
    },
    include: { booking: true },
  });

  const byDay = new Map<string, number>();
  for (const day of eachDay(start, end)) {
    byDay.set(day.toISOString().slice(0, 10), 0);
  }

  for (const bi of bookingItems) {
    const bufferedStart = addDays(bi.booking.startDate, -buffer);
    const bufferedEnd = addDays(bi.booking.endDate, buffer);
    const overlapStart = bufferedStart > start ? bufferedStart : start;
    const overlapEnd = bufferedEnd < end ? bufferedEnd : end;
    for (const day of eachDay(overlapStart, overlapEnd)) {
      const key = day.toISOString().slice(0, 10);
      byDay.set(key, (byDay.get(key) ?? 0) + bi.quantity);
    }
  }

  return byDay;
}

export type ItemConflict = {
  itemId: string;
  itemName: string;
  requestedQty: number;
  availableQty: number;
  worstDay: string;
};

/**
 * Checks whether the requested quantity of each item is available for the
 * whole [start, end] range. Returns a conflict per item that doesn't fit,
 * using the day within the range with the least availability.
 */
export async function checkAvailability(
  requests: { itemId: string; quantity: number }[],
  start: Date,
  end: Date,
  excludeBookingId?: string,
  db: Db = prisma
): Promise<ItemConflict[]> {
  const conflicts: ItemConflict[] = [];

  for (const req of requests) {
    const item = await db.item.findUniqueOrThrow({ where: { id: req.itemId } });
    const byDay = await getBookedQuantityByDay(req.itemId, start, end, excludeBookingId, db);

    let worstDay = "";
    let minAvailable = item.qtyTotal;
    for (const [day, booked] of byDay) {
      const available = item.qtyTotal - booked;
      if (available < minAvailable) {
        minAvailable = available;
        worstDay = day;
      }
    }

    if (req.quantity > minAvailable) {
      conflicts.push({
        itemId: item.id,
        itemName: item.name,
        requestedQty: req.quantity,
        availableQty: minAvailable,
        worstDay,
      });
    }
  }

  return conflicts;
}
