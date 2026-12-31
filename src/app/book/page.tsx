import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { createBookingAndRedirect } from "./actions";
import { StaffNav } from "@/components/staff-nav";
import { BookItemsFieldset } from "./BookItemsFieldset";

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ itemId?: string; error?: string }>;
}) {
  const { itemId, error } = await searchParams;
  const items = await prisma.item.findMany({
    where: { organizationId: DEFAULT_ORG_ID, active: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  return (
    <>
      <StaffNav />
    <main className="mx-auto max-w-2xl space-y-6 p-8">
      <div className="app-gradient-plum relative overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
        <h1 className="relative font-brand-heading text-3xl font-semibold">New booking request</h1>
      </div>

      {error && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-700 shadow-sm">{error}</div>
      )}

      <form action={createBookingAndRedirect} className="space-y-5">
        <fieldset className="app-card space-y-3 p-4">
          <legend className="px-1 text-sm font-medium text-brand-plum">Client</legend>
          <input
            name="clientName"
            required
            placeholder="Client name"
            className="w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-plum/50 focus:outline-none"
          />
          <input
            name="clientEmail"
            type="email"
            placeholder="Email"
            className="w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-plum/50 focus:outline-none"
          />
          <input
            name="clientPhone"
            placeholder="Phone"
            className="w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-plum/50 focus:outline-none"
          />
        </fieldset>

        <fieldset className="space-y-3 app-card p-4">
          <legend className="px-1 text-sm font-medium text-brand-plum">Event</legend>
          <input
            name="eventName"
            placeholder="Event name (e.g. Smith Wedding)"
            className="w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-plum/50 focus:outline-none"
          />
          <input
            name="venue"
            placeholder="Venue"
            className="w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-plum/50 focus:outline-none"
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
        </fieldset>

        <BookItemsFieldset
          items={items.map((item) => ({
            id: item.id,
            name: item.name,
            category: item.category,
            qtyTotal: item.qtyTotal,
            imageUrl: item.imageUrl,
          }))}
          preselectedItemId={itemId}
        />

        <button type="submit" className="rounded-full bg-brand-plum px-6 py-2.5 text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg">
          Submit booking request
        </button>
      </form>
    </main>
    </>
  );
}
