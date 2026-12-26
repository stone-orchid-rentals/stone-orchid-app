export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { acceptProposal } from "../../actions";
import { ClientBrandShell, BrandHeading, brandButtonClass } from "@/components/client-brand";
import { ImageCarousel } from "@/components/ImageCarousel";

function rentalDays(start: Date, end: Date): number {
  const ms = end.getTime() - start.getTime();
  return Math.max(1, Math.round(ms / (1000 * 60 * 60 * 24)) + 1);
}

export default async function ProposalViewPage({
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

  const days = rentalDays(proposal.startDate, proposal.endDate);

  if (proposal.status === "ACCEPTED") {
    return (
      <ClientBrandShell maxWidthClassName="max-w-lg">
        <div className="space-y-3 text-center">
          <BrandHeading>Proposal accepted</BrandHeading>
          <p className="text-brand-plum/70">
            Thanks, {proposal.clientName}! You already selected an option for {proposal.eventName || "your event"}.
            Check your email for your contract and invoice.
          </p>
        </div>
      </ClientBrandShell>
    );
  }

  return (
    <ClientBrandShell maxWidthClassName="max-w-3xl">
      <div className="space-y-2 text-center">
        <BrandHeading>Your Rental Proposal</BrandHeading>
        <p className="text-brand-plum/70">
          {proposal.eventName || "Your event"} · {proposal.startDate.toISOString().slice(0, 10)} →{" "}
          {proposal.endDate.toISOString().slice(0, 10)}
        </p>
        {proposal.venue && <p className="text-sm text-brand-plum/50">{proposal.venue}</p>}
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {proposal.options.map((option) => {
          const total = option.items.reduce(
            (sum, oi) => sum + oi.quantity * days * Number(oi.item.dailyRate ?? 0),
            0,
          );
          const heroImages = option.items.flatMap((oi) => oi.item.images.map((img) => img.url));
          return (
            <div
              key={option.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-brand-plum/10 bg-white shadow-sm transition-shadow hover:shadow-lg"
            >
              <ImageCarousel images={heroImages} alt={option.label} className="h-48" />
              <div className="app-gradient-plum p-5 text-white">
                <h2 className="font-brand-heading text-xl font-semibold">{option.label}</h2>
                {option.description && <p className="mt-1 text-sm text-white/70">{option.description}</p>}
              </div>
              <div className="flex-1 space-y-2 p-5 text-sm">
                {option.items.map((oi) => (
                  <div key={oi.id} className="flex items-center gap-3">
                    {oi.item.images[0] ? (
                      <img src={oi.item.images[0].url} alt={oi.item.name} className="h-10 w-10 rounded-lg object-cover" />
                    ) : (
                      <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-brand-blush to-brand-gold-light/40" />
                    )}
                    <div className="flex-1">
                      <div className="text-brand-plum">
                        {oi.item.name} x{oi.quantity}
                      </div>
                      {oi.item.description && <div className="text-xs text-brand-plum/50">{oi.item.description}</div>}
                    </div>
                  </div>
                ))}
                {option.items.length === 0 && <p className="text-brand-plum/40">No items in this option yet.</p>}
              </div>
              <div className="border-t border-brand-plum/10 p-5">
                <p className="mb-3 text-center font-brand-heading text-2xl font-semibold text-brand-plum">
                  ${total.toFixed(2)}
                </p>
                <form action={acceptProposal.bind(null, proposal.id, option.id)}>
                  <button type="submit" className={`${brandButtonClass} w-full`}>
                    Select this option
                  </button>
                </form>
              </div>
            </div>
          );
        })}
      </div>

      {proposal.options.length === 0 && (
        <p className="mt-10 text-center text-brand-plum/50">No options have been added to this proposal yet.</p>
      )}
    </ClientBrandShell>
  );
}
