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

Rented items:
{{items}}

Terms:
1. Client is responsible for the rented items from delivery/pickup until
   return/pickup by Vendor, and agrees to reimburse Vendor for any item lost
   or damaged beyond normal wear at replacement cost.
2. Cancellations within 14 days of the event date are non-refundable.
3. Final payment is due before the rental period begins unless otherwise
   agreed in writing.
4. This agreement is governed by the laws of the State of Florida.

By signing below, Client agrees to the terms above.
`;

/**
 * Renders the rental agreement text for a booking from the organization's
 * contract template (or the built-in default if none is set), substituting
 * {{placeholders}}. Called once at contract creation time and the result is
 * stored on the Contract row, so a later change to the booking or template
 * doesn't alter what the client already signed.
 */
export function renderContract(booking: FullBooking, organization: Organization): string {
  const template = organization.contractTemplate ?? DEFAULT_CONTRACT_TEMPLATE;

  const itemLines = booking.items
    .map((bi) => `  - ${bi.item.name} x${bi.quantity}${bi.item.dailyRate ? ` ($${bi.item.dailyRate}/day)` : ""}`)
    .join("\n");

  const values: Record<string, string> = {
    organizationName: organization.name,
    clientName: booking.client.name,
    eventName: booking.eventName || "Untitled event",
    venue: booking.venue || "TBD",
    startDate: fmtDate(booking.startDate),
    endDate: fmtDate(booking.endDate),
    items: itemLines || "  (none listed)",
  };

  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => values[key] ?? match);
}
