export const dynamic = "force-dynamic";

import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import type { BookingStatus } from "@/generated/prisma/client";
import { StaffNav } from "@/components/staff-nav";

const STAGES: { status: BookingStatus; label: string; accent: string }[] = [
  { status: "INQUIRY", label: "Inquiry", accent: "#b8894f" },
  { status: "CONTRACT_SENT", label: "Contract sent", accent: "#c9a86a" },
  { status: "CONTRACT_SIGNED", label: "Contract signed, unpaid", accent: "#7a8c6f" },
  { status: "PAID", label: "Paid, needs delivery", accent: "#4a2230" },
  { status: "DELIVERED", label: "Delivered, needs return", accent: "#361722" },
  { status: "RETURNED", label: "Returned (complete)", accent: "#9ca3af" },
];

export default async function DashboardPage() {
  const bookings = await prisma.booking.findMany({
    where: { organizationId: DEFAULT_ORG_ID, status: { not: "CANCELLED" } },
    include: { client: true },
    orderBy: { startDate: "asc" },
  });

  const byStatus = new Map<BookingStatus, typeof bookings>();
  for (const stage of STAGES) byStatus.set(stage.status, []);
  for (const b of bookings) byStatus.get(b.status)?.push(b);

  return (
    <>
      <StaffNav />
    <main className="mx-auto max-w-5xl space-y-6 p-8">
      <div className="app-gradient-plum relative overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
        <h1 className="relative font-brand-heading text-3xl font-semibold">Dashboard</h1>
        <p className="relative text-sm text-white/70">
          {bookings.length} {bookings.length === 1 ? "booking" : "bookings"} across every stage
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {STAGES.map((stage) => {
          const items = byStatus.get(stage.status) ?? [];
          return (
            <div
              key={stage.status}
              className="app-card app-card-hover overflow-hidden"
              style={{ borderTop: `3px solid ${stage.accent}` }}
            >
              <div className="p-4">
                <h2 className="mb-3 flex items-center justify-between text-sm font-medium text-brand-plum">
                  {stage.label}
                  <span
                    className="rounded-full px-2 py-0.5 text-xs font-semibold text-white"
                    style={{ backgroundColor: stage.accent }}
                  >
                    {items.length}
                  </span>
                </h2>
                <ul className="space-y-1.5">
                  {items.length === 0 && <li className="text-xs text-gray-400">No bookings at this stage</li>}
                  {items.map((b) => (
                    <li key={b.id}>
                      <Link
                        href={`/bookings/${b.id}`}
                        className="block rounded-lg border border-brand-plum/10 p-2.5 text-xs transition-all hover:-translate-y-0.5 hover:border-brand-gold/40 hover:bg-brand-blush/40 hover:shadow-sm"
                      >
                        <div className="font-medium text-gray-800">{b.eventName || b.client.name}</div>
                        <div className="text-gray-500">
                          {b.startDate.toISOString().slice(0, 10)} → {b.endDate.toISOString().slice(0, 10)}
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>
    </main>
    </>
  );
}
