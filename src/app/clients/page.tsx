import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { StaffNav } from "@/components/staff-nav";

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
    <main className="mx-auto max-w-3xl p-8 space-y-6">
      <div>
        <h1 className="font-brand-heading text-3xl font-semibold text-brand-plum">Clients</h1>
        <p className="text-sm text-gray-500">{clients.length} total</p>
      </div>

      <form className="flex gap-2">
        <input
          type="text"
          name="q"
          defaultValue={query}
          placeholder="Search by name, email, or phone"
          className="flex-1 rounded-lg border border-brand-plum/20 p-2 text-sm focus:border-brand-plum/50 focus:outline-none"
        />
        <button type="submit" className="rounded-lg bg-brand-plum px-4 py-2 text-sm text-white hover:bg-brand-plum-light">
          Search
        </button>
      </form>

      <ul className="divide-y divide-brand-plum/10 rounded-xl border border-brand-plum/10 bg-white">
        {clients.length === 0 && <li className="p-4 text-sm text-gray-500">No clients found.</li>}
        {clients.map((c) => {
          const lastBooking = c.bookings[0];
          const lifetimeValue = c.bookings
            .flatMap((b) => b.invoices)
            .reduce((sum, inv) => sum + Number(inv.amountPaid), 0);
          return (
            <li key={c.id}>
              <Link
                href={`/clients/${c.id}`}
                className="flex items-center justify-between p-4 text-sm transition-colors hover:bg-brand-blush/30"
              >
                <div>
                  <div className="font-medium text-gray-800">{c.name}</div>
                  <div className="text-gray-500">{c.email || c.phone || "—"}</div>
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
