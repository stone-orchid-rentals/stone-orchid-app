import type { Booking, BookingItem, Client, Item, Organization } from "@/generated/prisma/client";

type FullBooking = Booking & {
  client: Client;
  items: (BookingItem & { item: Item })[];
};

function fmtDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export const DEFAULT_CONTRACT_TEMPLATE = `RENTAL AGREEMENT

{{organizationName}} ("Vendor") and {{clientName}} ("Client")

Event: {{eventName}}
Venue: {{venue}}
Rental period: {{startDate}} through {{endDate}}

Rented items (replacement cost if lost or damaged beyond normal wear):
{{items}}

Total rental price: {{totalPrice}}
Security deposit: {{depositAmount}}

Terms:
1. Client is responsible for the rented items from delivery/pickup until
   return/pickup by Vendor, and agrees to reimburse Vendor for any item lost
   or damaged beyond normal wear at the replacement cost listed above.
2. Cancellations within 14 days of the event date are non-refundable.
3. Final payment is due before the rental period begins unless otherwise
   agreed in writing.
4. Items returned after the agreed return date/time are subject to an
   additional day's rental charge for each day late.
5. Items returned soiled beyond normal use (e.g. wax, food, mud, grass
   stains) are subject to a cleaning fee, deducted from the security
   deposit, in addition to any damage or loss charges above.
6. The security deposit is refunded after Vendor inspects the returned
   items, less any amounts owed under terms 4 and 5 above.
7. This agreement is governed by the laws of the State of Florida.

By signing below, Client agrees to the terms above.
`;

/**
 * Renders the rental agreement text for a booking from the organization's
 * contract template (or the built-in default if none is set), substituting
 * {{placeholders}}. Called once at contract creation time and the result is
 * stored on the Contract row, so a later change to the booking or template
 * doesn't alter what the client already signed.
 */
function rentalDays(booking: Pick<Booking, "startDate" | "endDate">): number {
  const ms = booking.endDate.getTime() - booking.startDate.getTime();
  return Math.max(1, Math.round(ms / (1000 * 60 * 60 * 24)) + 1);
}

export function renderContract(booking: FullBooking, organization: Organization): string {
  const template = organization.contractTemplate ?? DEFAULT_CONTRACT_TEMPLATE;
  const days = rentalDays(booking);

  const itemLines = booking.items
    .map((bi) => {
      const rate = bi.item.dailyRate ? ` ($${bi.item.dailyRate}/day)` : "";
      const replacement = bi.item.replacementCost ? `, replacement cost $${bi.item.replacementCost} each` : "";
      return `  - ${bi.item.name} x${bi.quantity}${rate}${replacement}`;
    })
    .join("\n");

  const totalPrice = booking.items.reduce(
    (sum, bi) => sum + (bi.item.dailyRate ? Number(bi.item.dailyRate) * bi.quantity * days : 0),
    0
  );

  const values: Record<string, string> = {
    organizationName: organization.name,
    clientName: booking.client.name,
    eventName: booking.eventName || "Untitled event",
    venue: booking.venue || "TBD",
    startDate: fmtDate(booking.startDate),
    endDate: fmtDate(booking.endDate),
    items: itemLines || "  (none listed)",
    totalPrice: `$${totalPrice.toFixed(2)}`,
    depositAmount: booking.depositAmount ? `$${booking.depositAmount}` : "$0.00 (none collected)",
  };

  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => values[key] ?? match);
}
