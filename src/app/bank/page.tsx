import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { importBankCsv, matchTransaction, unmatchTransaction, deleteTransaction } from "./actions";
import { StaffNav } from "@/components/staff-nav";

export default async function BankPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string; imported?: string }>;
}) {
  const { error, success, imported } = await searchParams;

  const [transactions, openInvoices] = await Promise.all([
    prisma.bankTransaction.findMany({
      where: { organizationId: DEFAULT_ORG_ID },
      orderBy: { date: "desc" },
      include: { matchedInvoice: { include: { booking: { include: { client: true } } } } },
    }),
    prisma.invoice.findMany({
      where: { status: { in: ["SENT", "PARTIALLY_PAID"] } },
      include: { booking: { include: { client: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const unmatched = transactions.filter((t) => !t.matchedInvoiceId);
  const matched = transactions.filter((t) => t.matchedInvoiceId);

  return (
    <>
      <StaffNav />
    <main className="mx-auto max-w-4xl space-y-6 p-8">
      <div className="app-gradient-plum relative flex items-center justify-between overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
        <h1 className="relative font-brand-heading text-2xl font-semibold">Bank reconciliation</h1>
        <Link href="/" className="relative text-sm text-white/70 transition-colors hover:text-white">
          ← Home
        </Link>
      </div>

      <p className="text-sm text-gray-500">
        No live bank connection — download a transaction CSV from your bank&apos;s website and upload it here to
        match deposits (checks, Zelle, cash) against open invoices.
      </p>

      {success && (
        <div className="rounded-xl border border-green-300 bg-green-50 p-3 text-sm text-green-800 shadow-sm">
          Imported {imported} transaction(s).
        </div>
      )}
      {error === "no-file" && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-700 shadow-sm">Please choose a CSV file.</div>
      )}
      {error === "empty" && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-700 shadow-sm">That CSV had no data rows.</div>
      )}
      {error === "columns" && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-700 shadow-sm">
          Couldn&apos;t find date/amount columns in that CSV. Most bank exports include headers like "Date" and
          "Amount" — check the file has those.
        </div>
      )}

      <form action={importBankCsv} className="app-card flex items-center gap-2 p-4">
        <input name="file" type="file" accept=".csv,text/csv" required className="text-sm" />
        <button
          type="submit"
          className="rounded-full bg-brand-plum px-4 py-2 text-sm text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
        >
          Import bank CSV
        </button>
      </form>

      <div>
        <h2 className="mb-2 font-brand-heading font-medium text-brand-plum">Unmatched transactions ({unmatched.length})</h2>
        <ul className="app-card divide-y divide-brand-plum/10 overflow-hidden">
          {unmatched.length === 0 && <li className="p-3 text-sm text-gray-500">Nothing to reconcile.</li>}
          {unmatched.map((txn) => (
            <li key={txn.id} className="flex items-center justify-between gap-3 p-3 text-sm transition-colors hover:bg-brand-blush/20">
              <div>
                <p>{txn.description || "(no description)"}</p>
                <p className="text-xs text-gray-500">
                  {txn.date.toISOString().slice(0, 10)} · ${Number(txn.amount).toFixed(2)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <form action={matchTransaction.bind(null, txn.id)} className="flex items-center gap-2">
                  <select name="invoiceId" required className="rounded-lg border border-brand-plum/15 p-1.5 text-xs">
                    <option value="">Match to invoice…</option>
                    {openInvoices.map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.booking.client.name} — ${(Number(inv.amountDue) - Number(inv.amountPaid)).toFixed(2)} due
                      </option>
                    ))}
                  </select>
                  <button type="submit" className="rounded-full border border-brand-plum/20 px-2.5 py-1 text-xs text-brand-plum hover:bg-brand-blush/40">
                    Match
                  </button>
                </form>
                <form action={deleteTransaction.bind(null, txn.id)}>
                  <button type="submit" className="text-xs text-gray-400 hover:underline">
                    Delete
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h2 className="mb-2 font-brand-heading font-medium text-brand-plum">Matched transactions ({matched.length})</h2>
        <ul className="app-card divide-y divide-brand-plum/10 overflow-hidden">
          {matched.length === 0 && <li className="p-3 text-sm text-gray-500">None yet.</li>}
          {matched.map((txn) => (
            <li key={txn.id} className="flex items-center justify-between gap-3 p-3 text-sm transition-colors hover:bg-brand-blush/20">
              <div>
                <p>{txn.description || "(no description)"}</p>
                <p className="text-xs text-gray-500">
                  {txn.date.toISOString().slice(0, 10)} · ${Number(txn.amount).toFixed(2)} → matched to{" "}
                  {txn.matchedInvoice && (
                    <Link href={`/invoices/${txn.matchedInvoice.id}`} className="text-brand-plum hover:underline">
                      {txn.matchedInvoice.booking.client.name}
                    </Link>
                  )}
                </p>
              </div>
              <form action={unmatchTransaction.bind(null, txn.id)}>
                <button type="submit" className="text-xs text-gray-400 hover:underline">
                  Unmatch
                </button>
              </form>
            </li>
          ))}
        </ul>
      </div>
    </main>
    </>
  );
}
