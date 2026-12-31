import type { Booking, BookingItem, Item, Organization } from "@/generated/prisma/client";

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

/**
 * Appends sales tax and/or a damage waiver line (both percentages of the
 * rental subtotal, from org settings) to a booking's rental line items.
 * The waiver is non-refundable and separate from the booking's security
 * deposit, which stays off the invoice entirely.
 */
export function applyTaxAndWaiver(
  lineItems: LineItemDraft[],
  organization: Pick<Organization, "taxRatePercent" | "damageWaiverPercent">
): LineItemDraft[] {
  const subtotal = sumLineItems(lineItems);
  const result = [...lineItems];

  const waiverRate = organization.damageWaiverPercent ? Number(organization.damageWaiverPercent) : 0;
  if (waiverRate > 0) {
    result.push({
      description: `Damage waiver (${waiverRate}%, non-refundable)`,
      quantity: 1,
      unitAmount: Math.round(subtotal * (waiverRate / 100) * 100) / 100,
    });
  }

  const taxRate = organization.taxRatePercent ? Number(organization.taxRatePercent) : 0;
  if (taxRate > 0) {
    result.push({
      description: `Sales tax (${taxRate}%)`,
      quantity: 1,
      unitAmount: Math.round(subtotal * (taxRate / 100) * 100) / 100,
    });
  }

  return result;
}
