import Link from "next/link";
import { importInventoryCsv } from "./actions";
import { StaffNav } from "@/components/staff-nav";
import { BulkPhotoUpload } from "./BulkPhotoUpload";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";

export default async function BulkInventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string; created?: string; updated?: string }>;
}) {
  const { error, success, created, updated } = await searchParams;

  const items = await prisma.item.findMany({
    where: { organizationId: DEFAULT_ORG_ID, active: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return (
    <>
      <StaffNav />
    <main className="mx-auto max-w-2xl space-y-6 p-8">
      <div className="app-gradient-plum relative flex items-center justify-between overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
        <h1 className="relative font-brand-heading text-2xl font-semibold">Bulk inventory tools</h1>
        <Link href="/inventory" className="relative text-sm text-white/70 transition-colors hover:text-white">
          ← Inventory
        </Link>
      </div>

      {success && (
        <div className="rounded-xl border border-green-300 bg-green-50 p-3 text-sm text-green-800 shadow-sm">
          Imported successfully: {created} item(s) created, {updated} item(s) updated.
        </div>
      )}
      {error === "no-file" && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-700 shadow-sm">
          Please choose a CSV file.
        </div>
      )}
      {error === "empty" && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-700 shadow-sm">
          That CSV had no data rows.
        </div>
      )}

      <div className="app-card space-y-2 p-4">
        <h2 className="font-brand-heading font-medium text-brand-plum">Export current inventory</h2>
        <p className="text-sm text-gray-500">
          Download a CSV of every active item, to edit in a spreadsheet and re-import.
        </p>
        <a
          href="/inventory/bulk/export"
          className="inline-block rounded-full border border-brand-plum/20 px-4 py-2 text-sm text-brand-plum hover:bg-brand-blush/40"
        >
          Download CSV
        </a>
      </div>

      <div className="app-card space-y-3 p-4">
        <h2 className="font-brand-heading font-medium text-brand-plum">Bulk photo upload</h2>
        <p className="text-sm text-gray-500">
          Drag in photos for many items at once — we&apos;ll guess which item each one belongs to by filename
          (e.g. <code className="font-mono text-xs">crystal-candelabra-1.jpg</code>), and you confirm or fix the
          match before uploading.
        </p>
        <BulkPhotoUpload items={items} />
      </div>

      <div className="app-card space-y-3 p-4">
        <h2 className="font-brand-heading font-medium text-brand-plum">Bulk add / update from CSV</h2>
        <p className="text-sm text-gray-500">
          Upload a CSV with these columns: <code className="font-mono text-xs">name, description, category,
          qtyTotal, dailyRate, dimensions, material, storageLocation, replacementCost, condition,
          conditionNotes, lowStockThreshold</code>. An item is matched by name (case-insensitive) — a match
          updates it, anything else creates a new item. <code className="font-mono text-xs">condition</code>{" "}
          must be GOOD, NEEDS_CLEANING, NEEDS_REPAIR, or RETIRED (defaults to GOOD).
        </p>
        <form action={importInventoryCsv} className="flex items-center gap-2">
          <input name="file" type="file" accept=".csv,text/csv" required className="text-sm" />
          <button
            type="submit"
            className="rounded-full bg-brand-plum px-4 py-2 text-sm text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
          >
            Import CSV
          </button>
        </form>
      </div>
    </main>
    </>
  );
}
