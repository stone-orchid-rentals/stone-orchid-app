import type { Booking, BookingItem, Item } from "@/generated/prisma/client";

type FullBooking = Booking & {
  items: (BookingItem & { item: Item })[];
};

export type LineItemDraft = {
  description: string;
  quantity: number;
  unitAmount: number;
};

function rentalDays(booking: Pick<Booking, "startDate" | "endDate">): number {
  const ms = booking.endDate.getTime() - booking.startDate.getTime();
  return Math.max(1, Math.round(ms / (1000 * 60 * 60 * 24)) + 1);
}

/**
 * Builds the line items for a booking's invoice: one per rented item
 * (quantity x daily rate x number of rental days). Items with no rate set
 * are skipped — staff can add them manually as a flat fee instead.
 */
export function buildLineItemsForBooking(booking: FullBooking): LineItemDraft[] {
  const days = rentalDays(booking);
  return booking.items
    .filter((bi) => bi.item.dailyRate != null)
    .map((bi) => ({
      description: `${bi.item.name} x${bi.quantity} (${days} day${days === 1 ? "" : "s"})`,
      quantity: bi.quantity,
      unitAmount: Number(bi.item.dailyRate) * days,
    }));
}

export function sumLineItems(items: LineItemDraft[]): number {
  return items.reduce((sum, li) => sum + li.quantity * li.unitAmount, 0);
}
