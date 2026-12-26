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
    <main className="mx-auto max-w-4xl p-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Bank reconciliation</h1>
        <Link href="/" className="text-sm text-gray-500 hover:underline">
          ← Home
        </Link>
      </div>

      <p className="text-sm text-gray-500">
        No live bank connection — download a transaction CSV from your bank&apos;s website and upload it here to
        match deposits (checks, Zelle, cash) against open invoices.
      </p>

      {success && (
        <div className="rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-800">
          Imported {imported} transaction(s).
        </div>
      )}
      {error === "no-file" && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">Please choose a CSV file.</div>
      )}
      {error === "empty" && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">That CSV had no data rows.</div>
      )}
      {error === "columns" && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          Couldn&apos;t find date/amount columns in that CSV. Most bank exports include headers like "Date" and
          "Amount" — check the file has those.
        </div>
      )}

      <form action={importBankCsv} className="flex items-center gap-2 rounded-lg border p-4">
        <input name="file" type="file" accept=".csv,text/csv" required className="text-sm" />
        <button type="submit" className="rounded-lg bg-brand-plum px-4 py-2 text-sm text-white">
          Import bank CSV
        </button>
      </form>

      <div>
        <h2 className="mb-2 font-medium">Unmatched transactions ({unmatched.length})</h2>
        <ul className="divide-y rounded-lg border">
          {unmatched.length === 0 && <li className="p-3 text-sm text-gray-500">Nothing to reconcile.</li>}
          {unmatched.map((txn) => (
            <li key={txn.id} className="flex items-center justify-between gap-3 p-3 text-sm">
              <div>
                <p>{txn.description || "(no description)"}</p>
                <p className="text-xs text-gray-500">
                  {txn.date.toISOString().slice(0, 10)} · ${Number(txn.amount).toFixed(2)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <form action={matchTransaction.bind(null, txn.id)} className="flex items-center gap-2">
                  <select name="invoiceId" required className="rounded border p-1.5 text-xs">
                    <option value="">Match to invoice…</option>
                    {openInvoices.map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.booking.client.name} — ${(Number(inv.amountDue) - Number(inv.amountPaid)).toFixed(2)} due
                      </option>
                    ))}
                  </select>
                  <button type="submit" className="rounded border px-2 py-1 text-xs">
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
        <h2 className="mb-2 font-medium">Matched transactions ({matched.length})</h2>
        <ul className="divide-y rounded-lg border">
          {matched.length === 0 && <li className="p-3 text-sm text-gray-500">None yet.</li>}
          {matched.map((txn) => (
            <li key={txn.id} className="flex items-center justify-between gap-3 p-3 text-sm">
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
