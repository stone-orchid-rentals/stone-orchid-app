import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { StaffNav } from "@/components/staff-nav";
import { EmptyState } from "@/components/EmptyState";
import { initialsOf } from "@/lib/initials";

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim();

  const clients = await prisma.client.findMany({
    where: {
      organizationId: DEFAULT_ORG_ID,
      ...(query
        ? {
            OR: [
              { name: { contains: query } },
              { email: { contains: query } },
              { phone: { contains: query } },
            ],
          }
        : {}),
    },
    orderBy: { name: "asc" },
    include: {
      bookings: {
        orderBy: { startDate: "desc" },
        include: { invoices: true },
      },
    },
  });

  return (
    <>
      <StaffNav />
    <main className="mx-auto max-w-3xl space-y-6 p-8">
      <div className="app-gradient-plum relative overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
        <h1 className="relative font-brand-heading text-3xl font-semibold">Clients</h1>
        <p className="relative text-sm text-white/70">{clients.length} total</p>
      </div>

      <form className="flex gap-2">
        <input
          type="text"
          name="q"
          defaultValue={query}
          placeholder="Search by name, email, or phone"
          className="flex-1 rounded-lg border border-brand-plum/20 bg-white p-2 text-sm shadow-sm focus:border-brand-gold focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-full bg-brand-plum px-4 py-2 text-sm text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
        >
          Search
        </button>
      </form>

      <ul className="app-card divide-y divide-brand-plum/10 overflow-hidden">
        {clients.length === 0 && (
          <li>
            <EmptyState
              icon={
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.75}>
                  <path
                    d="M17 20a4 4 0 00-10 0M12 13a4 4 0 100-8 4 4 0 000 8z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              }
              title={query ? "No clients match your search" : "No clients yet"}
              hint={query ? "Try a different name, email, or phone number." : "Clients are added automatically when a proposal is accepted or a booking is created."}
            />
          </li>
        )}
        {clients.map((c) => {
          const lastBooking = c.bookings[0];
          const lifetimeValue = c.bookings
            .flatMap((b) => b.invoices)
            .reduce((sum, inv) => sum + Number(inv.amountPaid), 0);
          return (
            <li key={c.id}>
              <Link
                href={`/clients/${c.id}`}
                className="flex items-center justify-between gap-3 p-4 text-sm transition-colors hover:bg-brand-blush/30"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-plum font-brand-heading text-sm font-semibold text-brand-gold-light">
                    {initialsOf(c.name)}
                  </div>
                  <div>
                    <div className="font-medium text-gray-800">{c.name}</div>
                    <div className="text-gray-500">{c.email || c.phone || "—"}</div>
                  </div>
                </div>
                <div className="text-right text-gray-500">
                  <div className="font-medium text-brand-plum">${lifetimeValue.toFixed(2)} lifetime</div>
                  <div className="text-xs">
                    {lastBooking ? `Last: ${lastBooking.startDate.toISOString().slice(0, 10)}` : "No bookings"}
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
    </>
  );
}
