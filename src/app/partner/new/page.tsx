import Link from "next/link";
import { createPartnerBooking } from "../actions";

export default function NewPartnerBookingPage() {
  return (
    <main className="mx-auto max-w-lg space-y-6 p-8">
      <div className="app-gradient-plum relative flex items-center justify-between overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
        <h1 className="relative font-brand-heading text-2xl font-semibold">New wedding</h1>
        <Link href="/partner" className="relative text-sm text-white/70 transition-colors hover:text-white">
          ← G&amp;G Corner
        </Link>
      </div>

      <form action={createPartnerBooking} className="app-card space-y-3 p-4">
        <input
          name="clientName"
          placeholder="Couple / client name"
          required
          className="w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-gold focus:outline-none"
        />
        <input
          name="eventName"
          placeholder="Event name (optional)"
          className="w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-gold focus:outline-none"
        />
        <input
          name="venue"
          placeholder="Venue (optional)"
          className="w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-gold focus:outline-none"
        />
        <div className="flex gap-3">
          <label className="flex-1 text-sm text-gray-600">
            Start date
            <input
              name="startDate"
              type="date"
              required
              className="mt-1 w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-plum/50 focus:outline-none"
            />
          </label>
          <label className="flex-1 text-sm text-gray-600">
            End date
            <input
              name="endDate"
              type="date"
              required
              className="mt-1 w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-plum/50 focus:outline-none"
            />
          </label>
        </div>
        <p className="text-xs text-gray-500">You&apos;ll add items and see live availability on the next step.</p>
        <button
          type="submit"
          className="rounded-full bg-brand-plum px-6 py-2.5 text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
        >
          Create &amp; add items
        </button>
      </form>
    </main>
  );
}
