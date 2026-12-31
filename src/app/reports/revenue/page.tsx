export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { StaffNav } from "@/components/staff-nav";
import { ReportsNav } from "@/components/ReportsNav";

export default async function RevenueReportPage() {
  const invoices = await prisma.invoice.findMany({
    where: { booking: { organizationId: DEFAULT_ORG_ID }, status: { in: ["PAID", "PARTIALLY_PAID"] } },
    include: { lineItems: true },
    orderBy: { paidAt: "desc" },
  });

  const bookings = await prisma.booking.findMany({
    where: { organizationId: DEFAULT_ORG_ID, depositAmount: { not: null } },
  });

  type MonthRow = { month: string; collected: number; tax: number };
  const byMonth = new Map<string, MonthRow>();

  for (const inv of invoices) {
    const d = inv.paidAt ?? inv.createdAt;
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const tax = inv.lineItems
      .filter((li) => li.description.startsWith("Sales tax"))
      .reduce((sum, li) => sum + li.quantity * Number(li.unitAmount), 0);

    if (!byMonth.has(key)) byMonth.set(key, { month: key, collected: 0, tax: 0 });
    const row = byMonth.get(key)!;
    row.collected += Number(inv.amountPaid);
    row.tax += tax;
  }

  const rows = [...byMonth.values()].sort((a, b) => b.month.localeCompare(a.month));
  const totalCollected = rows.reduce((sum, r) => sum + r.collected, 0);
  const totalTax = rows.reduce((sum, r) => sum + r.tax, 0);

  const depositsHeld = bookings.filter((b) => b.depositStatus === "HELD").reduce((sum, b) => sum + Number(b.depositAmount), 0);
  const depositsRefunded = bookings.filter((b) => b.depositStatus === "REFUNDED").reduce((sum, b) => sum + Number(b.depositAmount), 0);
  const depositsForfeited = bookings.filter((b) => b.depositStatus === "FORFEITED").reduce((sum, b) => sum + Number(b.depositAmount), 0);

  return (
    <>
      <StaffNav />
      <main className="mx-auto max-w-3xl space-y-6 p-8">
        <div className="app-gradient-plum relative overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
          <h1 className="relative font-brand-heading text-2xl font-semibold">Revenue &amp; tax summary</h1>
          <p className="relative text-sm text-white/70">
            Cash collected by month, from paid invoices.
          </p>
          <div className="relative mt-2">
            <a
              href="/reports/revenue/export"
              className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-white/20"
            >
              ↓ Export for accounting (CSV)
            </a>
          </div>
        </div>

        <ReportsNav active="/reports/revenue" />

        <div className="grid grid-cols-3 gap-4">
          <div className="app-card p-5 text-center">
            <div className="font-brand-heading text-2xl font-semibold text-brand-plum">${totalCollected.toFixed(2)}</div>
            <div className="mt-1 text-xs font-medium uppercase tracking-wide text-brand-gold">Total collected</div>
          </div>
          <div className="app-card p-5 text-center">
            <div className="font-brand-heading text-2xl font-semibold text-brand-plum">${totalTax.toFixed(2)}</div>
            <div className="mt-1 text-xs font-medium uppercase tracking-wide text-brand-gold">Tax collected</div>
          </div>
          <div className="app-card p-5 text-center">
            <div className="font-brand-heading text-2xl font-semibold text-brand-plum">${depositsHeld.toFixed(2)}</div>
            <div className="mt-1 text-xs font-medium uppercase tracking-wide text-brand-gold">Deposits held</div>
          </div>
        </div>

        <div>
          <h2 className="mb-2 font-brand-heading font-medium text-brand-plum">By month</h2>
          <div className="app-card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gradient-to-r from-brand-blush to-brand-blush/40 text-left text-xs uppercase tracking-wide text-brand-plum/70">
                <tr>
                  <th className="p-3">Month</th>
                  <th className="p-3 text-right">Collected</th>
                  <th className="p-3 text-right">Tax included</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-plum/10">
                {rows.length === 0 && (
                  <tr>
                    <td className="p-3 text-gray-500" colSpan={3}>
                      No paid invoices yet.
                    </td>
                  </tr>
                )}
                {rows.map((r, i) => (
                  <tr key={r.month} className={i % 2 === 1 ? "bg-brand-cream/40" : ""}>
                    <td className="p-3">{r.month}</td>
                    <td className="p-3 text-right font-medium text-brand-plum">${r.collected.toFixed(2)}</td>
                    <td className="p-3 text-right text-gray-500">${r.tax.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="app-card p-5 text-sm">
          <h2 className="mb-2 font-brand-heading font-medium text-brand-plum">Security deposits</h2>
          <div className="flex justify-between py-1">
            <span className="text-gray-500">Currently held</span>
            <span className="font-medium text-brand-plum">${depositsHeld.toFixed(2)}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-gray-500">Refunded</span>
            <span>${depositsRefunded.toFixed(2)}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-gray-500">Forfeited (damage)</span>
            <span>${depositsForfeited.toFixed(2)}</span>
          </div>
        </div>
      </main>
    </>
  );
}
