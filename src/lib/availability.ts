import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";

type Db = typeof prisma | Prisma.TransactionClient;

/** Normalize to a date-only value (UTC midnight) so day comparisons are exact. */
export function toDateOnly(d: Date | string): Date {
  const date = new Date(d);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function eachDay(start: Date, end: Date): Date[] {
  const days: Date[] = [];
  const cur = new Date(start);
  while (cur <= end) {
    days.push(new Date(cur));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return days;
}

export function addDays(d: Date, days: number): Date {
  const next = new Date(d);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

const ACTIVE_STATUSES = ["INQUIRY", "CONTRACT_SENT", "CONTRACT_SIGNED", "PAID", "DELIVERED"] as const;

/**
 * Returns booked quantity of an item per day over [start, end], counting
 * non-cancelled real Bookings AND other-than-converted G&G Corner partner
 * holds (so staff and the partner portal can never double-book the same
 * inventory against each other). excludeBookingId lets a booking being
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

  // Converted holds are excluded: the real Booking created from them (above)
  // already counts, so including both would double-count the same wedding.
  // An expired tentative hold is excluded too, so it can't tie up inventory
  // indefinitely; a Final wedding is a real commitment and never expires.
  const now = new Date();
  const partnerItems = await db.partnerBookingItem.findMany({
    where: {
      itemId,
      partnerBooking: {
        convertedProposalId: null,
        startDate: { lte: end },
        endDate: { gte: start },
        OR: [{ status: "FINAL" }, { holdExpiresAt: null }, { holdExpiresAt: { gt: now } }],
      },
    },
    include: { partnerBooking: true },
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

  for (const pi of partnerItems) {
    const overlapStart = pi.partnerBooking.startDate > start ? pi.partnerBooking.startDate : start;
    const overlapEnd = pi.partnerBooking.endDate < end ? pi.partnerBooking.endDate : end;
    for (const day of eachDay(overlapStart, overlapEnd)) {
      const key = day.toISOString().slice(0, 10);
      byDay.set(key, (byDay.get(key) ?? 0) + pi.quantity);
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

/**
 * Lowest available quantity of each given item across [start, end], counting
 * both real Bookings (with each item's turnaround buffer) and other
 * partner-entered holds (see PartnerBooking) against the total. Used by the
 * G&G Corner partner portal so a partner sees real availability instead of
 * just the raw count owned. Does the whole catalog in a handful of queries
 * (not one round trip per item), since this runs on every page load.
 */
export async function getMinAvailableQtyBulk(
  itemIds: string[],
  start: Date,
  end: Date,
  opts: { excludeBookingId?: string; excludePartnerBookingId?: string } = {},
  db: Db = prisma
): Promise<Map<string, number>> {
  if (itemIds.length === 0) return new Map();

  const items = await db.item.findMany({
    where: { id: { in: itemIds } },
    select: { id: true, qtyTotal: true, turnaroundDays: true },
  });

  const maxBuffer = Math.max(0, ...items.map((i) => i.turnaroundDays ?? 0));

  const bookingItems = await db.bookingItem.findMany({
    where: {
      itemId: { in: itemIds },
      booking: {
        status: { in: [...ACTIVE_STATUSES] },
        id: opts.excludeBookingId ? { not: opts.excludeBookingId } : undefined,
        startDate: { lte: addDays(end, maxBuffer) },
        endDate: { gte: addDays(start, -maxBuffer) },
      },
    },
    include: { booking: true },
  });

  // Converted holds are excluded: the real Booking created from them already
  // counts via bookingItems above, so including both would double-count the
  // same wedding against the same inventory. An expired tentative hold is
  // excluded too; a Final wedding is a real commitment and never expires.
  const now = new Date();
  const partnerItems = await db.partnerBookingItem.findMany({
    where: {
      itemId: { in: itemIds },
      partnerBooking: {
        id: opts.excludePartnerBookingId ? { not: opts.excludePartnerBookingId } : undefined,
        convertedProposalId: null,
        startDate: { lte: end },
        endDate: { gte: start },
        OR: [{ status: "FINAL" }, { holdExpiresAt: null }, { holdExpiresAt: { gt: now } }],
      },
    },
    include: { partnerBooking: true },
  });

  const result = new Map<string, number>();
  for (const item of items) {
    const buffer = item.turnaroundDays ?? 0;
    const byDay = new Map<string, number>();
    for (const day of eachDay(start, end)) byDay.set(day.toISOString().slice(0, 10), 0);

    for (const bi of bookingItems) {
      if (bi.itemId !== item.id) continue;
      const bufferedStart = addDays(bi.booking.startDate, -buffer);
      const bufferedEnd = addDays(bi.booking.endDate, buffer);
      const overlapStart = bufferedStart > start ? bufferedStart : start;
      const overlapEnd = bufferedEnd < end ? bufferedEnd : end;
      for (const day of eachDay(overlapStart, overlapEnd)) {
        const key = day.toISOString().slice(0, 10);
        byDay.set(key, (byDay.get(key) ?? 0) + bi.quantity);
      }
    }

    for (const pi of partnerItems) {
      if (pi.itemId !== item.id) continue;
      const overlapStart = pi.partnerBooking.startDate > start ? pi.partnerBooking.startDate : start;
      const overlapEnd = pi.partnerBooking.endDate < end ? pi.partnerBooking.endDate : end;
      for (const day of eachDay(overlapStart, overlapEnd)) {
        const key = day.toISOString().slice(0, 10);
        byDay.set(key, (byDay.get(key) ?? 0) + pi.quantity);
      }
    }

    let minAvailable = item.qtyTotal;
    for (const booked of byDay.values()) {
      const available = item.qtyTotal - booked;
      if (available < minAvailable) minAvailable = available;
    }
    result.set(item.id, minAvailable);
  }

  return result;
}
