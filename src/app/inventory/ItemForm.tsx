import type { Item } from "@/generated/prisma/client";
import { PhotoDropzone } from "@/components/PhotoDropzone";

const CONDITIONS = [
  { value: "GOOD", label: "Good" },
  { value: "NEEDS_CLEANING", label: "Needs cleaning" },
  { value: "NEEDS_REPAIR", label: "Needs repair" },
  { value: "RETIRED", label: "Retired" },
] as const;

export function ItemForm({
  item,
  action,
  submitLabel,
}: {
  item?: Item;
  action: (formData: FormData) => void;
  submitLabel: string;
}) {
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm text-gray-600 sm:col-span-2">
          Name
          <input name="name" required defaultValue={item?.name} className="mt-1 w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-plum/50 focus:outline-none" />
        </label>
        <label className="block text-sm text-gray-600 sm:col-span-2">
          Description
          <textarea name="description" defaultValue={item?.description ?? ""} rows={2} className="mt-1 w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-plum/50 focus:outline-none" />
        </label>
        <label className="block text-sm text-gray-600">
          Category
          <input name="category" defaultValue={item?.category ?? ""} className="mt-1 w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-plum/50 focus:outline-none" />
        </label>
        <label className="block text-sm text-gray-600">
          Daily rate ($)
          <input name="dailyRate" type="number" step="0.01" defaultValue={item?.dailyRate?.toString() ?? ""} className="mt-1 w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-plum/50 focus:outline-none" />
        </label>
        <label className="block text-sm text-gray-600">
          Quantity owned
          <input name="qtyTotal" type="number" min={1} defaultValue={item?.qtyTotal ?? 1} className="mt-1 w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-plum/50 focus:outline-none" />
        </label>
        <label className="block text-sm text-gray-600">
          Low-stock alert threshold
          <input
            name="lowStockThreshold"
            type="number"
            min={0}
            defaultValue={item?.lowStockThreshold ?? ""}
            placeholder="e.g. 2 (optional)"
            className="mt-1 w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-plum/50 focus:outline-none"
          />
        </label>
        <label className="block text-sm text-gray-600">
          Turnaround time (days)
          <input
            name="turnaroundDays"
            type="number"
            min={0}
            defaultValue={item?.turnaroundDays ?? 0}
            placeholder="e.g. 1 (cleaning/re-potting buffer)"
            className="mt-1 w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-plum/50 focus:outline-none"
          />
        </label>
        <label className="block text-sm text-gray-600">
          Dimensions
          <input name="dimensions" defaultValue={item?.dimensions ?? ""} placeholder={'e.g. 30" x 30" x 42"'} className="mt-1 w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-plum/50 focus:outline-none" />
        </label>
        <label className="block text-sm text-gray-600">
          Material / color
          <input name="material" defaultValue={item?.material ?? ""} className="mt-1 w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-plum/50 focus:outline-none" />
        </label>
        <label className="block text-sm text-gray-600">
          Storage location
          <input name="storageLocation" defaultValue={item?.storageLocation ?? ""} placeholder="e.g. Warehouse shelf B3" className="mt-1 w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-plum/50 focus:outline-none" />
        </label>
        <label className="block text-sm text-gray-600">
          Replacement cost ($)
          <input name="replacementCost" type="number" step="0.01" defaultValue={item?.replacementCost?.toString() ?? ""} className="mt-1 w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-plum/50 focus:outline-none" />
        </label>
        <label className="block text-sm text-gray-600">
          Condition
          <select name="condition" defaultValue={item?.condition ?? "GOOD"} className="mt-1 w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-plum/50 focus:outline-none">
            {CONDITIONS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm text-gray-600">
          Condition notes
          <input name="conditionNotes" defaultValue={item?.conditionNotes ?? ""} placeholder="e.g. small chip, dry clean only" className="mt-1 w-full rounded-lg border border-brand-plum/20 p-2 focus:border-brand-plum/50 focus:outline-none" />
        </label>
        <div className="sm:col-span-2">
          <span className="mb-1 block text-sm text-gray-600">
            Photos {item && <span className="text-xs text-gray-500">(added here, appended to the gallery below)</span>}
          </span>
          <PhotoDropzone />
        </div>
      </div>
      <button type="submit" className="rounded-full bg-brand-plum px-6 py-2.5 text-white hover:bg-brand-plum-light">
        {submitLabel}
      </button>
    </form>
  );
}
