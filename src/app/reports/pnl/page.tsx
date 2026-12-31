export const dynamic = "force-dynamic";

import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { StaffNav } from "@/components/staff-nav";
import { ReportsNav } from "@/components/ReportsNav";

function monthKey(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default async function PnlReportPage() {
  const [invoices, expenses] = await Promise.all([
    prisma.invoice.findMany({
      where: { booking: { organizationId: DEFAULT_ORG_ID }, status: { in: ["PAID", "PARTIALLY_PAID"] } },
      select: { amountPaid: true, paidAt: true, createdAt: true },
    }),
    prisma.expense.findMany({ where: { organizationId: DEFAULT_ORG_ID } }),
  ]);

  type Row = { month: string; revenue: number; expenses: number };
  const byMonth = new Map<string, Row>();

  function row(key: string): Row {
    if (!byMonth.has(key)) byMonth.set(key, { month: key, revenue: 0, expenses: 0 });
    return byMonth.get(key)!;
  }

  for (const inv of invoices) {
    const key = monthKey(inv.paidAt ?? inv.createdAt);
    row(key).revenue += Number(inv.amountPaid);
  }
  for (const e of expenses) {
    const key = monthKey(e.date);
    row(key).expenses += Number(e.amount);
  }

  const rows = [...byMonth.values()].sort((a, b) => b.month.localeCompare(a.month));
  const totalRevenue = rows.reduce((sum, r) => sum + r.revenue, 0);
  const totalExpenses = rows.reduce((sum, r) => sum + r.expenses, 0);
  const netProfit = totalRevenue - totalExpenses;

  const byCategory = new Map<string, number>();
  for (const e of expenses) {
    byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + Number(e.amount));
  }
  const categoryRows = [...byCategory.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <>
      <StaffNav />
      <main className="mx-auto max-w-3xl space-y-6 p-8">
        <div className="app-gradient-plum relative overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
          <h1 className="relative font-brand-heading text-2xl font-semibold">Profit &amp; Loss</h1>
          <p className="relative text-sm text-white/70">Revenue collected minus recorded expenses, by month.</p>
          <Link href="/expenses" className="relative mt-2 inline-block text-sm text-white/70 underline hover:text-white">
            Manage expenses →
          </Link>
        </div>

        <ReportsNav active="/reports/pnl" />

        <div className="grid grid-cols-3 gap-4">
          <div className="app-card p-5 text-center">
            <div className="font-brand-heading text-2xl font-semibold text-brand-plum">${totalRevenue.toFixed(2)}</div>
            <div className="mt-1 text-xs font-medium uppercase tracking-wide text-brand-gold">Revenue</div>
          </div>
          <div className="app-card p-5 text-center">
            <div className="font-brand-heading text-2xl font-semibold text-brand-plum">${totalExpenses.toFixed(2)}</div>
            <div className="mt-1 text-xs font-medium uppercase tracking-wide text-brand-gold">Expenses</div>
          </div>
          <div className="app-card p-5 text-center">
            <div className={`font-brand-heading text-2xl font-semibold ${netProfit >= 0 ? "text-brand-plum" : "text-red-600"}`}>
              ${netProfit.toFixed(2)}
            </div>
            <div className="mt-1 text-xs font-medium uppercase tracking-wide text-brand-gold">Net profit</div>
          </div>
        </div>

        <div>
          <h2 className="mb-2 font-brand-heading font-medium text-brand-plum">By month</h2>
          <div className="app-card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gradient-to-r from-brand-blush to-brand-blush/40 text-left text-xs uppercase tracking-wide text-brand-plum/70">
                <tr>
                  <th className="p-3">Month</th>
                  <th className="p-3 text-right">Revenue</th>
                  <th className="p-3 text-right">Expenses</th>
                  <th className="p-3 text-right">Net</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-plum/10">
                {rows.length === 0 && (
                  <tr>
                    <td className="p-3 text-gray-500" colSpan={4}>
                      Nothing recorded yet.
                    </td>
                  </tr>
                )}
                {rows.map((r, i) => {
                  const net = r.revenue - r.expenses;
                  return (
                    <tr key={r.month} className={i % 2 === 1 ? "bg-brand-cream/40" : ""}>
                      <td className="p-3">{r.month}</td>
                      <td className="p-3 text-right text-gray-600">${r.revenue.toFixed(2)}</td>
                      <td className="p-3 text-right text-gray-600">${r.expenses.toFixed(2)}</td>
                      <td className={`p-3 text-right font-medium ${net >= 0 ? "text-brand-plum" : "text-red-600"}`}>
                        ${net.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {categoryRows.length > 0 && (
          <div>
            <h2 className="mb-2 font-brand-heading font-medium text-brand-plum">Expenses by category</h2>
            <div className="app-card overflow-hidden">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-brand-plum/10">
                  {categoryRows.map(([category, amount], i) => (
                    <tr key={category} className={i % 2 === 1 ? "bg-brand-cream/40" : ""}>
                      <td className="p-3">{category}</td>
                      <td className="p-3 text-right font-medium text-brand-plum">${amount.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
