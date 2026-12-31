import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { EmptyState } from "@/components/EmptyState";

export const dynamic = "force-dynamic";

export default async function PartnerHomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = (q ?? "").trim();

  const bookings = await prisma.partnerBooking.findMany({
    where: {
      organizationId: DEFAULT_ORG_ID,
      ...(query
        ? {
            OR: [
              { clientName: { contains: query, mode: "insensitive" } },
              { eventName: { contains: query, mode: "insensitive" } },
              { venue: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: { items: true },
    orderBy: { startDate: "asc" },
  });

  const tentative = bookings.filter((b) => b.status === "TENTATIVE");
  const final = bookings.filter((b) => b.status === "FINAL");

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-8">
      <div className="app-gradient-plum relative flex items-center justify-between overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
        <div className="relative">
          <h1 className="font-brand-heading text-3xl font-semibold">G&amp;G Corner</h1>
          <p className="mt-1 text-sm text-white/70">Weddings entered directly — shared between you and Stone Orchid.</p>
        </div>
        <Link
          href="/partner/new"
          className="relative rounded-full bg-white px-4 py-2 text-sm font-medium text-brand-plum shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg"
        >
          + New wedding
        </Link>
      </div>

      <form action="/partner" className="flex gap-2">
        <input
          name="q"
          defaultValue={query}
          placeholder="Search by couple, event, or venue…"
          className="flex-1 rounded-lg border border-brand-plum/20 p-2 text-sm focus:border-brand-gold focus:outline-none"
        />
        <button type="submit" className="rounded-full border border-brand-plum/20 px-4 py-2 text-sm text-brand-plum hover:bg-brand-blush/40">
          Search
        </button>
      </form>

      <section className="app-card overflow-hidden">
        <h2 className="border-b border-brand-plum/10 bg-brand-blush/30 px-4 py-2 text-sm font-medium text-brand-plum">
          Tentative ({tentative.length})
        </h2>
        <ul className="divide-y divide-brand-plum/10">
          {tentative.length === 0 && (
            <li>
              <EmptyState
                icon={
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.75}>
                    <path d="M8 4v2M16 4v2M4 9h16M6 6h12a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2z" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                }
                title={query ? "No tentative weddings match your search" : "No tentative weddings"}
                hint={query ? "Try a different name or venue." : "Add one with “+ New wedding” to hold a date."}
              />
            </li>
          )}
          {tentative.map((b) => (
            <PartnerRow key={b.id} booking={b} />
          ))}
        </ul>
      </section>

      <section className="app-card overflow-hidden">
        <h2 className="border-b border-brand-plum/10 bg-brand-blush/30 px-4 py-2 text-sm font-medium text-brand-plum">
          Final ({final.length})
        </h2>
        <ul className="divide-y divide-brand-plum/10">
          {final.length === 0 && <li className="p-4 text-sm text-gray-400">{query ? "No matches." : "None yet."}</li>}
          {final.map((b) => (
            <PartnerRow key={b.id} booking={b} />
          ))}
        </ul>
      </section>
    </main>
  );
}

function PartnerRow({
  booking,
}: {
  booking: {
    id: string;
    clientName: string;
    eventName: string | null;
    startDate: Date;
    endDate: Date;
    status: "TENTATIVE" | "FINAL";
    holdExpiresAt: Date | null;
    items: { quantity: number }[];
    convertedProposalId: string | null;
  };
}) {
  const pieceCount = booking.items.reduce((sum, i) => sum + i.quantity, 0);
  const holdExpired = booking.status === "TENTATIVE" && booking.holdExpiresAt != null && booking.holdExpiresAt < new Date();
  return (
    <li>
      <Link href={`/partner/${booking.id}`} className="flex items-center justify-between gap-3 p-4 text-sm transition-colors hover:bg-brand-blush/30">
        <div>
          <div className="font-medium text-gray-800">{booking.eventName || booking.clientName}</div>
          <div className="text-gray-500">
            {booking.clientName !== booking.eventName ? `${booking.clientName} · ` : ""}
            {booking.startDate.toISOString().slice(0, 10)} → {booking.endDate.toISOString().slice(0, 10)} · {pieceCount}{" "}
            {pieceCount === 1 ? "piece" : "pieces"}
          </div>
        </div>
        {booking.convertedProposalId && (
          <span className="rounded-full bg-brand-plum px-2.5 py-1 text-xs font-medium text-brand-gold-light">Converted</span>
        )}
        {holdExpired && !booking.convertedProposalId && (
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-700">Hold expired</span>
        )}
      </Link>
    </li>
  );
}
