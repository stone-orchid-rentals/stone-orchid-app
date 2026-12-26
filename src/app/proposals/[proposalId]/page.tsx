export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { addOption, deleteOption, addOptionItem, removeOptionItem, sendProposal } from "../actions";
import { StaffNav } from "@/components/staff-nav";

const STATUS_STYLES: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-600",
  SENT: "bg-brand-blush text-brand-plum",
  ACCEPTED: "bg-green-100 text-green-700",
  DECLINED: "bg-red-100 text-red-700",
};

function rentalDays(start: Date, end: Date): number {
  const ms = end.getTime() - start.getTime();
  return Math.max(1, Math.round(ms / (1000 * 60 * 60 * 24)) + 1);
}

export default async function ProposalBuilderPage({
  params,
}: {
  params: Promise<{ proposalId: string }>;
}) {
  const { proposalId } = await params;
  const proposal = await prisma.proposal.findUnique({
    where: { id: proposalId },
    include: {
      options: {
        include: { items: { include: { item: { include: { images: { orderBy: { sortOrder: "asc" } } } } } } },
        orderBy: { sortOrder: "asc" },
      },
    },
  });
  if (!proposal) notFound();

  const items = await prisma.item.findMany({
    where: { organizationId: DEFAULT_ORG_ID, active: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  const days = rentalDays(proposal.startDate, proposal.endDate);
  const viewUrl = `/proposals/${proposal.id}/view`;

  return (
    <>
      <StaffNav />
      <main className="mx-auto max-w-3xl space-y-6 p-8">
        <div className="app-gradient-plum relative flex items-center justify-between overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
          <div className="relative">
            <h1 className="font-brand-heading text-2xl font-semibold">{proposal.eventName || proposal.clientName}</h1>
            <p className="text-sm text-white/70">{proposal.clientName}</p>
          </div>
          <Link href="/proposals" className="relative text-sm text-white/70 transition-colors hover:text-white">
            ← All proposals
          </Link>
        </div>

        <div className="app-card flex items-center justify-between p-5 text-sm">
          <div className="space-y-1">
            <p>
              <span className="text-gray-500">Status:</span>{" "}
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium shadow-sm ${STATUS_STYLES[proposal.status]}`}>
                {proposal.status}
              </span>
            </p>
            <p>
              <span className="text-gray-500">Dates:</span> {proposal.startDate.toISOString().slice(0, 10)} →{" "}
              {proposal.endDate.toISOString().slice(0, 10)} ({days} day{days === 1 ? "" : "s"})
            </p>
            {proposal.venue && (
              <p>
                <span className="text-gray-500">Venue:</span> {proposal.venue}
              </p>
            )}
          </div>
          {proposal.status !== "ACCEPTED" && (
            <form action={sendProposal.bind(null, proposal.id)}>
              <button
                type="submit"
                className="rounded-full bg-brand-plum px-4 py-2 text-sm text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
              >
                {proposal.status === "DRAFT" ? "Send to client" : "Re-send to client"}
              </button>
            </form>
          )}
        </div>

        <div className="app-card p-4 text-sm">
          <span className="text-gray-500">Client view link: </span>
          <Link href={viewUrl} className="font-mono text-brand-plum hover:underline">
            {viewUrl}
          </Link>
        </div>

        {proposal.status !== "ACCEPTED" && (
          <details className="app-card p-5">
            <summary className="cursor-pointer font-brand-heading font-medium text-brand-plum">+ Add option (package)</summary>
            <form action={addOption.bind(null, proposal.id)} className="mt-4 flex gap-2 text-sm">
              <input
                name="label"
                required
                placeholder="Label (e.g. Essential, Deluxe)"
                className="flex-1 rounded-lg border border-brand-plum/20 p-2 focus:border-brand-gold focus:outline-none"
              />
              <input
                name="description"
                placeholder="Short description (optional)"
                className="flex-1 rounded-lg border border-brand-plum/20 p-2 focus:border-brand-gold focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-full bg-brand-plum px-4 py-2 text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
              >
                Add
              </button>
            </form>
          </details>
        )}

        <div className="space-y-6">
          {proposal.options.map((option) => {
            const total = option.items.reduce(
              (sum, oi) => sum + oi.quantity * days * Number(oi.item.dailyRate ?? 0),
              0,
            );
            return (
              <div key={option.id} className="app-card overflow-hidden">
                <div className="flex items-center justify-between border-b border-brand-plum/10 bg-gradient-to-r from-brand-blush to-brand-blush/40 p-4">
                  <div>
                    <h2 className="font-brand-heading font-medium text-brand-plum">
                      {option.label}
                      {option.isSelected && (
                        <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                          Selected by client
                        </span>
                      )}
                    </h2>
                    {option.description && <p className="text-xs text-gray-500">{option.description}</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-brand-plum">${total.toFixed(2)}</span>
                    {proposal.status !== "ACCEPTED" && (
                      <form action={deleteOption.bind(null, proposal.id, option.id)}>
                        <button type="submit" className="text-xs text-gray-400 hover:underline">
                          Delete
                        </button>
                      </form>
                    )}
                  </div>
                </div>

                <ul className="divide-y divide-brand-plum/10 text-sm">
                  {option.items.length === 0 && <li className="p-3 text-gray-400">No items yet.</li>}
                  {option.items.map((oi) => (
                    <li key={oi.id} className="flex items-center justify-between p-3">
                      <span className="flex items-center gap-2.5">
                        {oi.item.images[0] ? (
                          <img src={oi.item.images[0].url} alt="" className="h-8 w-8 rounded-md object-cover" />
                        ) : (
                          <span className="h-8 w-8 rounded-md bg-gradient-to-br from-brand-blush to-brand-gold-light/40" />
                        )}
                        {oi.item.name} x{oi.quantity}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-gray-500">
                          ${(oi.quantity * days * Number(oi.item.dailyRate ?? 0)).toFixed(2)}
                        </span>
                        {proposal.status !== "ACCEPTED" && (
                          <form action={removeOptionItem.bind(null, proposal.id, oi.id)}>
                            <button type="submit" className="text-xs text-gray-400 hover:underline">
                              Remove
                            </button>
                          </form>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>

                {proposal.status !== "ACCEPTED" && (
                  <form
                    action={addOptionItem.bind(null, proposal.id, option.id)}
                    className="flex items-center gap-2 border-t border-brand-plum/10 p-3 text-sm"
                  >
                    <select name="itemId" required className="flex-1 rounded-lg border border-brand-plum/20 p-2">
                      <option value="">Add an item…</option>
                      {items.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} {item.dailyRate ? `($${item.dailyRate}/day)` : "(no rate)"}
                        </option>
                      ))}
                    </select>
                    <input
                      name="quantity"
                      type="number"
                      defaultValue={1}
                      min={1}
                      className="w-20 rounded-lg border border-brand-plum/20 p-2"
                    />
                    <button
                      type="submit"
                      className="rounded-full border border-brand-plum/20 px-3.5 py-2 text-brand-plum hover:bg-brand-blush/40"
                    >
                      Add
                    </button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      </main>
    </>
  );
}
