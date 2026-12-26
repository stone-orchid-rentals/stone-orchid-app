export const dynamic = "force-dynamic";

import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import type { BookingStatus } from "@/generated/prisma/client";
import { StaffNav } from "@/components/staff-nav";

const STAGES: { status: BookingStatus; label: string }[] = [
  { status: "INQUIRY", label: "Inquiry" },
  { status: "CONTRACT_SENT", label: "Contract sent" },
  { status: "CONTRACT_SIGNED", label: "Contract signed, unpaid" },
  { status: "PAID", label: "Paid, needs delivery" },
  { status: "DELIVERED", label: "Delivered, needs return" },
  { status: "RETURNED", label: "Returned (complete)" },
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
    <main className="mx-auto max-w-5xl p-8 space-y-6">
      <div>
        <h1 className="font-brand-heading text-3xl font-semibold text-brand-plum">Dashboard</h1>
        <p className="text-sm text-gray-500">
          {bookings.length} {bookings.length === 1 ? "booking" : "bookings"} across every stage
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {STAGES.map((stage) => {
          const items = byStatus.get(stage.status) ?? [];
          return (
            <div key={stage.status} className="rounded-xl border border-brand-plum/10 bg-white p-4">
              <h2 className="mb-3 flex items-center justify-between text-sm font-medium text-brand-plum">
                {stage.label}
                <span className="rounded-full bg-brand-blush px-2 py-0.5 text-xs font-semibold text-brand-plum">
                  {items.length}
                </span>
              </h2>
              <ul className="space-y-1.5">
                {items.length === 0 && <li className="text-xs text-gray-400">No bookings at this stage</li>}
                {items.map((b) => (
                  <li key={b.id}>
                    <Link
                      href={`/bookings/${b.id}`}
                      className="block rounded-lg border border-brand-plum/10 p-2.5 text-xs transition-colors hover:border-brand-plum/30 hover:bg-brand-blush/40"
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
          );
        })}
      </div>
    </main>
    </>
  );
}
