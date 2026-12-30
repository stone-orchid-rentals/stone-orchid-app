/** Tailwind classes for a booking-status pill, color-coded by pipeline stage. */
export const BOOKING_STATUS_COLORS: Record<string, string> = {
  INQUIRY: "bg-amber-100 text-amber-800",
  CONTRACT_SENT: "bg-brand-gold-light/40 text-brand-gold",
  CONTRACT_SIGNED: "bg-brand-sage/20 text-brand-sage",
  PAID: "bg-brand-plum/10 text-brand-plum",
  DELIVERED: "bg-brand-plum text-white",
  RETURNED: "bg-gray-100 text-gray-500",
  CANCELLED: "bg-red-100 text-red-700",
};
