export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { StaffNav } from "@/components/staff-nav";
import { addExpense, deleteExpense } from "./actions";

const COMMON_CATEGORIES = ["Supplies", "Repairs & Maintenance", "Storage/Rent", "Vehicle & Delivery", "Marketing", "Insurance", "Other"];

export default async function ExpensesPage() {
  const expenses = await prisma.expense.findMany({
    where: { organizationId: DEFAULT_ORG_ID },
    orderBy: { date: "desc" },
  });

  const total = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

  return (
    <>
      <StaffNav />
      <main className="mx-auto max-w-2xl space-y-6 p-8">
        <div className="app-gradient-plum relative flex items-center justify-between overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
          <div className="relative">
            <h1 className="font-brand-heading text-2xl font-semibold">Expenses</h1>
            <p className="text-sm text-white/70">{expenses.length} recorded · ${total.toFixed(2)} total</p>
          </div>
        </div>

        <form action={addExpense} className="app-card space-y-3 p-5">
          <h2 className="font-brand-heading font-medium text-brand-plum">Add expense</h2>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm text-gray-500">
              Date
              <input
                name="date"
                type="date"
                required
                defaultValue={new Date().toISOString().slice(0, 10)}
                className="mt-1 w-full rounded-lg border border-brand-plum/15 p-2 text-sm focus:border-brand-gold focus:outline-none"
              />
            </label>
            <label className="block text-sm text-gray-500">
              Amount
              <input
                name="amount"
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="0.00"
                className="mt-1 w-full rounded-lg border border-brand-plum/15 p-2 text-sm focus:border-brand-gold focus:outline-none"
              />
            </label>
          </div>
          <label className="block text-sm text-gray-500">
            Category
            <input
              name="category"
              list="expense-categories"
              required
              placeholder="e.g. Supplies"
              className="mt-1 w-full rounded-lg border border-brand-plum/15 p-2 text-sm focus:border-brand-gold focus:outline-none"
            />
            <datalist id="expense-categories">
              {COMMON_CATEGORIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </label>
          <label className="block text-sm text-gray-500">
            Description (optional)
            <input
              name="description"
              placeholder="What was this for?"
              className="mt-1 w-full rounded-lg border border-brand-plum/15 p-2 text-sm focus:border-brand-gold focus:outline-none"
            />
          </label>
          <button
            type="submit"
            className="rounded-full bg-brand-plum px-4 py-2 text-sm text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
          >
            Add expense
          </button>
        </form>

        <div className="app-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gradient-to-r from-brand-blush to-brand-blush/40 text-left text-xs uppercase tracking-wide text-brand-plum/70">
              <tr>
                <th className="p-3">Date</th>
                <th className="p-3">Category</th>
                <th className="p-3">Description</th>
                <th className="p-3 text-right">Amount</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-plum/10">
              {expenses.length === 0 && (
                <tr>
                  <td className="p-3 text-gray-500" colSpan={5}>
                    No expenses recorded yet.
                  </td>
                </tr>
              )}
              {expenses.map((e, i) => (
                <tr key={e.id} className={i % 2 === 1 ? "bg-brand-cream/40" : ""}>
                  <td className="p-3 whitespace-nowrap">{e.date.toISOString().slice(0, 10)}</td>
                  <td className="p-3">{e.category}</td>
                  <td className="p-3 text-gray-500">{e.description ?? "—"}</td>
                  <td className="p-3 text-right font-medium text-brand-plum">${Number(e.amount).toFixed(2)}</td>
                  <td className="p-3 text-right">
                    <form action={deleteExpense}>
                      <input type="hidden" name="id" value={e.id} />
                      <button type="submit" className="text-xs text-gray-400 hover:text-red-600 hover:underline">
                        Delete
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
