import Link from "next/link";
import { importInventoryCsv } from "./actions";
import { StaffNav } from "@/components/staff-nav";

export default async function BulkInventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string; created?: string; updated?: string }>;
}) {
  const { error, success, created, updated } = await searchParams;

  return (
    <>
      <StaffNav />
    <main className="mx-auto max-w-2xl p-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Bulk inventory tools</h1>
        <Link href="/inventory" className="text-sm text-gray-500 hover:underline">
          ← Inventory
        </Link>
      </div>

      {success && (
        <div className="rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-800">
          Imported successfully: {created} item(s) created, {updated} item(s) updated.
        </div>
      )}
      {error === "no-file" && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          Please choose a CSV file.
        </div>
      )}
      {error === "empty" && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          That CSV had no data rows.
        </div>
      )}

      <div className="rounded-lg border p-4 space-y-2">
        <h2 className="font-medium">Export current inventory</h2>
        <p className="text-sm text-gray-500">
          Download a CSV of every active item, to edit in a spreadsheet and re-import.
        </p>
        <a href="/inventory/bulk/export" className="inline-block rounded-lg border px-4 py-2 text-sm">
          Download CSV
        </a>
      </div>

      <div className="rounded-lg border p-4 space-y-3">
        <h2 className="font-medium">Bulk add / update from CSV</h2>
        <p className="text-sm text-gray-500">
          Upload a CSV with these columns: <code className="font-mono text-xs">name, description, category,
          qtyTotal, dailyRate, dimensions, material, storageLocation, replacementCost, condition,
          conditionNotes, lowStockThreshold</code>. An item is matched by name (case-insensitive) — a match
          updates it, anything else creates a new item. <code className="font-mono text-xs">condition</code>{" "}
          must be GOOD, NEEDS_CLEANING, NEEDS_REPAIR, or RETIRED (defaults to GOOD).
        </p>
        <form action={importInventoryCsv} className="flex items-center gap-2">
          <input name="file" type="file" accept=".csv,text/csv" required className="text-sm" />
          <button type="submit" className="rounded-lg bg-brand-plum px-4 py-2 text-sm text-white">
            Import CSV
          </button>
        </form>
      </div>
    </main>
    </>
  );
}
