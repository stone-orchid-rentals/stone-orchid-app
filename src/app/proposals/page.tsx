export const dynamic = "force-dynamic";

import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { createProposal } from "./actions";
import { StaffNav } from "@/components/staff-nav";
import { EmptyState } from "@/components/EmptyState";

const STATUS_STYLES: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-600",
  SENT: "bg-brand-blush text-brand-plum",
  ACCEPTED: "bg-green-100 text-green-700",
  DECLINED: "bg-red-100 text-red-700",
};

export default async function ProposalsPage() {
  const proposals = await prisma.proposal.findMany({
    where: { organizationId: DEFAULT_ORG_ID },
    orderBy: { createdAt: "desc" },
  });

  return (
    <>
      <StaffNav />
      <main className="mx-auto max-w-3xl space-y-6 p-8">
        <div className="app-gradient-plum relative overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
          <h1 className="relative font-brand-heading text-3xl font-semibold">Proposals</h1>
          <p className="relative text-sm text-white/70">{proposals.length} total</p>
        </div>

        <details className="app-card p-5">
          <summary className="cursor-pointer font-brand-heading font-medium text-brand-plum">
            + New proposal
          </summary>
          <form action={createProposal} className="mt-4 space-y-3 text-sm">
            <input
              name="clientName"
              required
              placeholder="Client name"
              className="w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-gold focus:outline-none"
            />
            <div className="flex gap-2">
              <input
                name="clientEmail"
                type="email"
                placeholder="Email"
                className="flex-1 rounded-lg border border-brand-plum/20 p-2 focus:border-brand-gold focus:outline-none"
              />
              <input
                name="clientPhone"
                placeholder="Phone"
                className="flex-1 rounded-lg border border-brand-plum/20 p-2 focus:border-brand-gold focus:outline-none"
              />
            </div>
            <div className="flex gap-2">
              <input
                name="eventName"
                placeholder="Event name"
                className="flex-1 rounded-lg border border-brand-plum/20 p-2 focus:border-brand-gold focus:outline-none"
              />
              <input
                name="venue"
                placeholder="Venue"
                className="flex-1 rounded-lg border border-brand-plum/20 p-2 focus:border-brand-gold focus:outline-none"
              />
            </div>
            <div className="flex gap-3">
              <label className="flex-1 text-xs text-gray-500">
                Start date
                <input
                  name="startDate"
                  type="date"
                  required
                  className="mt-1 w-full rounded-lg border border-brand-plum/20 p-2 text-sm focus:border-brand-gold focus:outline-none"
                />
              </label>
              <label className="flex-1 text-xs text-gray-500">
                End date
                <input
                  name="endDate"
                  type="date"
                  required
                  className="mt-1 w-full rounded-lg border border-brand-plum/20 p-2 text-sm focus:border-brand-gold focus:outline-none"
                />
              </label>
            </div>
            <button
              type="submit"
              className="rounded-full bg-brand-plum px-5 py-2.5 text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
            >
              Create proposal
            </button>
          </form>
        </details>

        <ul className="app-card divide-y divide-brand-plum/10 overflow-hidden">
          {proposals.length === 0 && (
            <li>
              <EmptyState
                icon={
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.75}>
                    <path
                      d="M9 12h6M9 16h4M8 4h8a2 2 0 012 2v14l-4-2-2 2-2-2-4 2V6a2 2 0 012-2z"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                }
                title="No proposals yet"
                hint="Create one above to start building rental packages for a client."
              />
            </li>
          )}
          {proposals.map((p) => (
            <li key={p.id}>
              <Link
                href={`/proposals/${p.id}`}
                className="flex items-center justify-between p-4 text-sm transition-colors hover:bg-brand-blush/30"
              >
                <div>
                  <div className="font-medium text-gray-800">{p.eventName || p.clientName}</div>
                  <div className="text-gray-500">{p.clientName}</div>
                </div>
                <div className="text-right text-gray-500">
                  <div className="text-xs">
                    {p.startDate.toISOString().slice(0, 10)} → {p.endDate.toISOString().slice(0, 10)}
                  </div>
                  <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium shadow-sm ${STATUS_STYLES[p.status]}`}>
                    {p.status}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
